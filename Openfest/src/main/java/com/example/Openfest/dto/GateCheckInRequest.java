package com.example.Openfest.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class GateCheckInRequest {

    @NotNull(message = "Event ID is required")
    private Long eventId;

    @NotBlank(message = "Ticket code is required")
    private String ticketCode;

    public GateCheckInRequest() {
    }

    public GateCheckInRequest(Long eventId, String ticketCode) {
        this.eventId = eventId;
        this.ticketCode = ticketCode;
    }

    public Long getEventId() {
        return eventId;
    }

    public void setEventId(Long eventId) {
        this.eventId = eventId;
    }

    public String getTicketCode() {
        return ticketCode;
    }

    public void setTicketCode(String ticketCode) {
        this.ticketCode = ticketCode;
    }
}
