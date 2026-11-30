package com.example.Openfest.dto;

import com.example.Openfest.entity.EventGuard;

import java.time.LocalDateTime;

public class EventGuardResponse {

    private Long id;
    private Long eventId;
    private String guardEmail;
    private LocalDateTime assignedAt;

    public EventGuardResponse() {
    }

    public static EventGuardResponse fromEntity(EventGuard guard) {
        EventGuardResponse response = new EventGuardResponse();
        response.id = guard.getId();
        response.eventId = guard.getEvent() != null ? guard.getEvent().getId() : null;
        response.guardEmail = guard.getGuardEmail();
        response.assignedAt = guard.getAssignedAt();
        return response;
    }

    public Long getId() {
        return id;
    }

    public Long getEventId() {
        return eventId;
    }

    public String getGuardEmail() {
        return guardEmail;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }
}
