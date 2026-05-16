package com.costco.expense.repository;

import com.costco.expense.model.SearchCache;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface SearchCacheRepository extends MongoRepository<SearchCache, String> {
    Optional<SearchCache> findByQuery(String query);
}
