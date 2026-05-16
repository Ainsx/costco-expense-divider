package com.costco.expense.service;

import com.costco.expense.model.SearchCache;
import com.costco.expense.repository.SearchCacheRepository;
import io.github.cdimascio.dotenv.Dotenv;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class GoogleSearchService {

    private final SearchCacheRepository cacheRepo;
    private final RestTemplate restTemplate = new RestTemplate();
    private final String serperApiKey;

    public GoogleSearchService(SearchCacheRepository cacheRepo) {
        this.cacheRepo = cacheRepo;
        Dotenv dotenv = Dotenv.configure().directory("./").ignoreIfMissing().load();
        this.serperApiKey = dotenv.get("SERPER_API_KEY");
    }

    public SearchCache search(String query) {
        Optional<SearchCache> cached = cacheRepo.findByQuery(query);
        if (cached.isPresent() && cached.get().getImageUrl() != null) return cached.get();

        SearchCache result = new SearchCache();
        result.setQuery(query);

        if (serperApiKey != null) {
            trySerper(query, result);
        }

        if (result.getImageUrl() == null) {
            tryOpenFoodFacts(query, result);
        }

        if (result.getImageUrl() != null) {
            cached.ifPresent(c -> cacheRepo.deleteById(c.getId()));
            return cacheRepo.save(result);
        }
        return result;
    }

    private void trySerper(String query, SearchCache result) {
        try {
            String expanded = expandQuery(query);
            String url = "https://google.serper.dev/images";

            HttpHeaders headers = new HttpHeaders();
            headers.set("X-API-KEY", serperApiKey);
            headers.set("Content-Type", "application/json");

            String body = "{\"q\":\"Costco " + expanded.replace("\"", "\\\"") + "\",\"num\":1}";

            ResponseEntity<Map> response = restTemplate.exchange(
                    url, HttpMethod.POST, new HttpEntity<>(body, headers), Map.class);

            Map<?, ?> responseBody = response.getBody();
            if (responseBody == null) return;

            List<?> images = (List<?>) responseBody.get("images");
            if (images == null || images.isEmpty()) return;

            Map<?, ?> image = (Map<?, ?>) images.get(0);
            result.setTitle((String) image.get("title"));
            result.setImageUrl((String) image.get("imageUrl"));
            result.setLink((String) image.get("link"));
        } catch (Exception ignored) {}
    }

    private void tryOpenFoodFacts(String query, SearchCache result) {
        try {
            String url = UriComponentsBuilder
                    .fromHttpUrl("https://world.openfoodfacts.org/cgi/search.pl")
                    .queryParam("search_terms", query)
                    .queryParam("search_simple", 1)
                    .queryParam("action", "process")
                    .queryParam("json", 1)
                    .queryParam("page_size", 1)
                    .toUriString();

            Map<?, ?> response = restTemplate.getForObject(url, Map.class);
            if (response == null) return;

            List<?> products = (List<?>) response.get("products");
            if (products == null || products.isEmpty()) return;

            Map<?, ?> product = (Map<?, ?>) products.get(0);
            String imageUrl = (String) product.get("image_url");
            if (imageUrl == null) imageUrl = (String) product.get("image_front_url");
            if (imageUrl == null) return;

            result.setTitle((String) product.get("product_name"));
            result.setImageUrl(imageUrl);
        } catch (Exception ignored) {}
    }

    private String expandQuery(String query) {
        return query
                .replaceAll("(?i)^KS\\s+", "Kirkland ")
                .replaceAll("(?i)\\bBUF\\b", "Buffalo")
                .replaceAll("(?i)\\bCHCKN\\b", "Chicken")
                .replaceAll("(?i)\\bGRLLD\\b", "Grilled")
                .replaceAll("(?i)\\bGRD\\b", "Ground")
                .replaceAll("(?i)\\bPK\\b", "Pack")
                .replaceAll("(?i)\\bTRKY\\b", "Turkey")
                .replaceAll("(?i)\\bSNDW\\b", "Sandwich")
                .replaceAll("(?i)\\bHNYCMB\\b", "Honeycomb")
                .replaceAll("(?i)\\bSPCY\\b", "Spicy")
                .replaceAll("(?i)\\bSPRKLNG\\b", "Sparkling")
                .replaceAll("(?i)\\b5DZ\\b", "5 Dozen")
                .replaceAll("(?i)\\bCT\\b", "Count")
                .trim();
    }
}
