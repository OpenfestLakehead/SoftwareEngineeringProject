package com.example.Openfest.dto;

import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.EventStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CreateEventRequest {

    @NotBlank(message = "Event title is required")
    @Size(max = 150, message = "Event title must not exceed 150 characters")
    private String title;

    private String description;

    @NotBlank(message = "Address is required")
    private String addressfield1;

    @NotBlank(message = "City is required")
    private String city;

    @NotNull(message = "Capacity limit is required")
    @Min(value = 1, message = "Capacity must be at least 1")
    private Integer capacity;

    @NotNull(message = "Age restriction is required")
    private AgeRestriction ageRestriction;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.00", message = "Price cannot be negative")
    private BigDecimal price;

    @NotNull(message = "Event status is required (DRAFT or PUBLISHED)")
    private EventStatus status;

    @NotNull(message = "Event start date and time is required")
    private LocalDateTime startTime;

    private String imageUrl;

    public CreateEventRequest() {
    }

    public CreateEventRequest(String title, String description, String addressfield1, String city,
                              Integer capacity, AgeRestriction ageRestriction,
                              BigDecimal price, EventStatus status) {
        this.title = title;
        this.description = description;
        this.addressfield1 = addressfield1;
        this.city = city;
        this.capacity = capacity;
        this.ageRestriction = ageRestriction;
        this.price = price;
        this.status = status;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getAddressfield1() {
        return addressfield1;
    }

    public void setAddressfield1(String addressfield1) {
        this.addressfield1 = addressfield1;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public void setCapacity(Integer capacity) {
        this.capacity = capacity;
    }

    public AgeRestriction getAgeRestriction() {
        return ageRestriction;
    }

    public void setAgeRestriction(AgeRestriction ageRestriction) {
        this.ageRestriction = ageRestriction;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public EventStatus getStatus() {
        return status;
    }

    public void setStatus(EventStatus status) {
        this.status = status;
    }

    public LocalDateTime getStartTime() {
        return startTime;
    }

    public void setStartTime(LocalDateTime startTime) {
        this.startTime = startTime;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }
}
