package com.costco.expense.controller;

import com.costco.expense.model.Item;
import com.costco.expense.model.Session;
import com.costco.expense.service.ExpenseService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/sessions")
public class ExpenseController {

    private final ExpenseService service;

    public ExpenseController(ExpenseService service) {
        this.service = service;
    }

    @PostMapping
    public Session createSession(@RequestBody List<String> people) {
        return service.createSession(people);
    }

    @GetMapping("/{id}")
    public Session getSession(@PathVariable String id) {
        return service.getSession(id);
    }

    @PostMapping("/{id}/items")
    public Session addItem(@PathVariable String id, @RequestBody Item item) {
        return service.addItem(id, item);
    }

    @PostMapping("/{id}/items/bulk")
    public Session addItems(@PathVariable String id, @RequestBody List<Item> items) {
        return service.addItems(id, items);
    }

    @DeleteMapping("/{id}/items/{index}")
    public Session deleteItem(@PathVariable String id, @PathVariable int index) {
        return service.deleteItem(id, index);
    }

    @PutMapping("/{id}/items/{index}")
    public Session updateItem(@PathVariable String id, @PathVariable int index, @RequestBody Item item) {
        return service.updateItem(id, index, item);
    }

    @PatchMapping("/{id}/tax")
    public Session setTax(@PathVariable String id, @RequestBody Map<String, Double> body) {
        return service.setTax(id, body.get("tax"));
    }

    @GetMapping("/{id}/calculate")
    public Map<String, Double> calculate(@PathVariable String id) {
        return service.calculate(id);
    }
}
