package com.costco.expense.controller;

import com.costco.expense.model.Item;
import com.costco.expense.model.ParseResult;
import com.costco.expense.model.SearchCache;
import com.costco.expense.service.GoogleSearchService;
import com.costco.expense.service.ReceiptParserService;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

@RestController
@RequestMapping("/api/receipt")
@CrossOrigin(origins = "http://localhost:5173")
public class ReceiptController {

    private final ReceiptParserService parser;
    private final GoogleSearchService search;

    public ReceiptController(ReceiptParserService parser, GoogleSearchService search) {
        this.parser = parser;
        this.search = search;
    }

    @PostMapping("/parse")
    public ParseResult parseReceipt(@RequestParam("file") MultipartFile file) throws IOException {
        return parser.parse(file);
    }

    @PostMapping("/debug-text")
    public String debugText(@RequestParam("file") MultipartFile file) throws IOException {
        return parser.extractRawText(file);
    }

    @GetMapping("/search")
    public SearchCache searchItem(@RequestParam("q") String query) {
        return search.search(query);
    }

    @PostMapping("/search/batch")
    public List<SearchCache> searchBatch(@RequestBody List<String> queries) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(Math.min(queries.size(), 8));
        List<Future<SearchCache>> futures = queries.stream()
                .map(q -> pool.submit(() -> search.search(q)))
                .toList();
        pool.shutdown();
        List<SearchCache> results = new java.util.ArrayList<>();
        for (Future<SearchCache> f : futures) results.add(f.get());
        return results;
    }
}
