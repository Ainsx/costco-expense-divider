package com.costco.expense.model;

import java.util.List;

public class ParseResult {
    private List<Item> items;
    private double tax;

    public ParseResult(List<Item> items, double tax) {
        this.items = items;
        this.tax = tax;
    }

    public List<Item> getItems() { return items; }
    public double getTax() { return tax; }
}
