package com.costco.expense.service;

import com.costco.expense.model.Item;
import com.costco.expense.model.Session;
import com.costco.expense.repository.SessionRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ExpenseService {

    private final SessionRepository repo;

    public ExpenseService(SessionRepository repo) {
        this.repo = repo;
    }

    public Session createSession(List<String> people) {
        Session session = new Session();
        session.setPeople(people);
        return repo.save(session);
    }

    public Session addItem(String sessionId, Item item) {
        Session session = repo.findById(sessionId).orElseThrow();
        session.getItems().add(item);
        return repo.save(session);
    }

    public Session addItems(String sessionId, List<Item> items) {
        Session session = repo.findById(sessionId).orElseThrow();
        session.getItems().addAll(items);
        return repo.save(session);
    }

    public Session deleteItem(String sessionId, int index) {
        Session session = repo.findById(sessionId).orElseThrow();
        List<Item> items = session.getItems();
        if (index >= 0 && index < items.size()) {
            items.remove(index);
        }
        return repo.save(session);
    }

    public Session updateItem(String sessionId, int index, Item item) {
        Session session = repo.findById(sessionId).orElseThrow();
        List<Item> items = session.getItems();
        if (index >= 0 && index < items.size()) {
            items.set(index, item);
        }
        return repo.save(session);
    }

    public Session setTax(String sessionId, double tax) {
        Session session = repo.findById(sessionId).orElseThrow();
        session.setTax(tax);
        return repo.save(session);
    }

    public Session getSession(String sessionId) {
        return repo.findById(sessionId).orElseThrow();
    }

    public Map<String, Double> calculate(String sessionId) {
        Session session = repo.findById(sessionId).orElseThrow();
        Map<String, Double> subtotals = new HashMap<>();
        Map<String, Double> taxableSubtotals = new HashMap<>();
        for (String person : session.getPeople()) {
            subtotals.put(person, 0.0);
            taxableSubtotals.put(person, 0.0);
        }

        for (Item item : session.getItems()) {
            Map<String, Double> shares = item.getOwnerShares();
            if (shares != null && !shares.isEmpty()) {
                for (Map.Entry<String, Double> e : shares.entrySet()) {
                    double amount = item.getPrice() * e.getValue();
                    subtotals.merge(e.getKey(), amount, Double::sum);
                    if (item.isTaxable()) taxableSubtotals.merge(e.getKey(), amount, Double::sum);
                }
            } else {
                List<String> owners = item.getOwners();
                if (owners == null || owners.isEmpty()) continue;
                double split = item.getPrice() / owners.size();
                for (String owner : owners) {
                    subtotals.merge(owner, split, Double::sum);
                    if (item.isTaxable()) taxableSubtotals.merge(owner, split, Double::sum);
                }
            }
        }

        double tax = session.getTax();
        double grandTaxable = taxableSubtotals.values().stream().mapToDouble(Double::doubleValue).sum();

        Map<String, Double> totals = new HashMap<>();
        for (String person : session.getPeople()) {
            double taxShare = grandTaxable > 0 ? taxableSubtotals.get(person) / grandTaxable : 0;
            totals.put(person, subtotals.get(person) + taxShare * tax);
        }

        return totals;
    }
}
