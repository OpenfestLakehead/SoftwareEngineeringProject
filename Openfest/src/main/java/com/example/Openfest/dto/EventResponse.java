package com.example.Openfest.dto;

import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;

import java.time.LocalDateTime;

public class EventResponse {

    private Long id;
    private Long creatorId;
    private String creatorEmail;
    private String title;
    private String description;
    private String addressfield1;
    private String city;
    private String location;
    private Integer capacity;
    private Integer availableSpots;
    private AgeRestriction ageRestriction;
    private Long priceCents;
    private boolean organizerStripeReady;
    private EventStatus status;
    private LocalDateTime createdAt;

    public EventResponse() {
    }

    public static EventResponse fromEntity(Event event) {
        return fromEntity(event, null);
    }

    public static EventResponse fromEntity(Event event, Integer availableSpots) {
        EventResponse response = new EventResponse();
        response.id = event.getId();
        if (event.getCreator() != null) {
            response.creatorId = event.getCreator().getId();
            response.creatorEmail = event.getCreator().getEmail();
            response.organizerStripeReady = event.getCreator().isStripePayoutReady();
        }
        response.title = event.getTitle();
        response.description = event.getDescription();
        response.addressfield1 = event.getAddressfield1();
        response.city = event.getCity();
        response.location = event.getLocation();
        response.capacity = event.getCapacity();
        response.availableSpots = availableSpots;
        response.ageRestriction = event.getAgeRestriction();
        response.priceCents = event.getPriceCents();
        response.status = event.getStatus();
        response.createdAt = event.getCreatedAt();
        return response;
    }

    public Long getId() {
        return id;
    }

    public Long getCreatorId() {
        return creatorId;
    }

    public String getCreatorEmail() {
        return creatorEmail;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getAddressfield1() {
        return addressfield1;
    }

    public String getCity() {
        return city;
    }

    public String getLocation() {
        return location;
    }

    public Integer getCapacity() {
        return capacity;
    }

    public Integer getAvailableSpots() {
        return availableSpots;
    }

    public AgeRestriction getAgeRestriction() {
        return ageRestriction;
    }

    public Long getPriceCents() {
        return priceCents;
    }

    public boolean isOrganizerStripeReady() {
        return organizerStripeReady;
    }

    public EventStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
