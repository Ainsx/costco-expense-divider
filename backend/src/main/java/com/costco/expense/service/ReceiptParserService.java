package com.costco.expense.service;

import com.costco.expense.model.Item;
import com.costco.expense.model.ParseResult;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class ReceiptParserService {

    // Matches regular items and discount lines (trailing dash = negative price, / prefix = coupon ref)
    private static final Pattern LINE_PATTERN = Pattern.compile(
            "(\\d{4,9})\\s+([A-Z0-9/\"][A-Z0-9/&\\s'\"\\-.]{1,30})\\s+(-?)(\\d+\\.\\d{2})(-?)\\s*([AEFNY])?"
    );

    // CRV/deposit line: e.g. "EE/4164501 5.25" — add to previous item
    private static final Pattern CRV_PATTERN = Pattern.compile(
            "^EE/\\d+\\s+(\\d+\\.\\d{2})$"
    );

    // Extra fee lines attached to previous item (bag fee, tire fee, battery fee, env fee)
    private static final Pattern FEE_PATTERN = Pattern.compile(
            "(?i)^(\\d{4,9}\\s+)?(CA BAG|BAG FEE|TIRE FEE|CA TIRE|BATT FEE|ENV FEE|ENVIRO|RECYCLE FEE|STATE FEE).*?(\\d+\\.\\d{2})$"
    );

    private static final Pattern TAX_PATTERN = Pattern.compile(
            "(?i)(?:\\w+\\s+)?tax\\s+(\\d+\\.\\d{2})"
    );

    private static final Pattern SKIP_PATTERN = Pattern.compile(
            "(?i)\\b(total|subtotal|ebt|cash|change|tend|credit|debit|visa|mastercard|approved|redemp|crv)\\b"
    );

    public String extractRawText(MultipartFile file) throws IOException {
        PDDocument doc = Loader.loadPDF(file.getBytes());
        PDFTextStripper stripper = new PDFTextStripper();
        String text = stripper.getText(doc);
        doc.close();
        return text;
    }

    public ParseResult parse(MultipartFile file) throws IOException {
        PDDocument doc = Loader.loadPDF(file.getBytes());
        PDFTextStripper stripper = new PDFTextStripper();
        String text = stripper.getText(doc);
        doc.close();

        List<Item> items = new ArrayList<>();
        double parsedTax = 0;

        for (String line : text.split("\\n")) {
            line = line.trim();

            // CRV deposit — add to previous item
            Matcher crvMatcher = CRV_PATTERN.matcher(line);
            if (crvMatcher.find() && !items.isEmpty()) {
                double crv = Double.parseDouble(crvMatcher.group(1));
                Item prev = items.get(items.size() - 1);
                prev.setPrice(Math.round((prev.getPrice() + crv) * 100.0) / 100.0);
                continue;
            }

            // Other fees (bag, tire, battery, env) — add to previous item
            Matcher feeMatcher = FEE_PATTERN.matcher(line);
            if (feeMatcher.find() && !items.isEmpty()) {
                double fee = Double.parseDouble(feeMatcher.group(3));
                Item prev = items.get(items.size() - 1);
                prev.setPrice(Math.round((prev.getPrice() + fee) * 100.0) / 100.0);
                continue;
            }

            // Try to extract tax line first
            Matcher taxMatcher = TAX_PATTERN.matcher(line);
            if (taxMatcher.find()) {
                parsedTax = Double.parseDouble(taxMatcher.group(1));
                continue;
            }

            Matcher m = LINE_PATTERN.matcher(line);
            if (m.find()) {
                String description = m.group(2).trim();
                boolean negative = !m.group(3).isEmpty() || !m.group(5).isEmpty();
                double price = Double.parseDouble(m.group(4));
                if (negative) price = -price;
                String taxCode = m.group(6);

                if (SKIP_PATTERN.matcher(description).find()) continue;

                if (price < 0 && !items.isEmpty()) {
                    Item prev = items.get(items.size() - 1);
                    double discounted = Math.round((prev.getPrice() + price) * 100.0) / 100.0;
                    if (discounted <= 0) {
                        items.remove(items.size() - 1);
                    } else {
                        prev.setPrice(discounted);
                    }
                    continue;
                }

                if (price <= 0) continue;
                // Skip coupon reference lines (description starts with /) that have positive price
                if (description.startsWith("/")) continue;

                Item item = new Item();
                item.setName(description);
                item.setPrice(price);
                item.setTaxable("A".equals(taxCode) || "Y".equals(taxCode));
                item.setOwners(new ArrayList<>());
                items.add(item);
            }
        }

        return new ParseResult(items, parsedTax);
    }
}
