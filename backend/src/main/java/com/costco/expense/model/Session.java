package com.costco.expense.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.ArrayList;
import java.util.List;

@Document(collection = "sessions")
public class Session {
    @Id
    private String id;
    private List<String> people = new ArrayList<>();
    private List<Item> items = new ArrayList<>();
    private double tax = 0;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public List<String> getPeople() { return people; }
    public void setPeople(List<String> people) { this.people = people; }
    public List<Item> getItems() { return items; }
    public void setItems(List<Item> items) { this.items = items; }
    public double getTax() { return tax; }
    public void setTax(double tax) { this.tax = tax; }
}
