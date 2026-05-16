package com.costco.expense.model;

import java.util.List;
import java.util.Map;

public class Item {
    private String name;
    private double price;
    private boolean taxable;
    private List<String> owners;
    private Map<String, Double> ownerShares; // if set, keys=person values=ratio (sum=1), overrides equal split

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public double getPrice() { return price; }
    public void setPrice(double price) { this.price = price; }
    public boolean isTaxable() { return taxable; }
    public void setTaxable(boolean taxable) { this.taxable = taxable; }
    public List<String> getOwners() { return owners; }
    public void setOwners(List<String> owners) { this.owners = owners; }
    public Map<String, Double> getOwnerShares() { return ownerShares; }
    public void setOwnerShares(Map<String, Double> ownerShares) { this.ownerShares = ownerShares; }
}
