package com.example.Openfest.dto;

public class GateCheckInResponse {

    public static final String OUTCOME_CHECKED_IN = "CHECKED_IN";
    public static final String OUTCOME_ALREADY_CHECKED_IN = "ALREADY_CHECKED_IN";
    public static final String OUTCOME_CANCELLED = "CANCELLED";
    public static final String OUTCOME_INVALID_TICKET = "INVALID_TICKET";

    private String outcome;
    private String message;
    private TicketResponse ticket;

    public GateCheckInResponse() {
    }

    public GateCheckInResponse(String outcome, String message, TicketResponse ticket) {
        this.outcome = outcome;
        this.message = message;
        this.ticket = ticket;
    }

    public static GateCheckInResponse checkedIn(TicketResponse ticket) {
        return new GateCheckInResponse(
                OUTCOME_CHECKED_IN,
                "Attendee checked in successfully.",
                ticket
        );
    }

    public static GateCheckInResponse alreadyCheckedIn(TicketResponse ticket) {
        return new GateCheckInResponse(
                OUTCOME_ALREADY_CHECKED_IN,
                "Ticket has already been checked in.",
                ticket
        );
    }

    public static GateCheckInResponse cancelled(TicketResponse ticket) {
        return new GateCheckInResponse(
                OUTCOME_CANCELLED,
                "This ticket has been cancelled and cannot be checked in.",
                ticket
        );
    }

    public static GateCheckInResponse invalid(String message) {
        return new GateCheckInResponse(
                OUTCOME_INVALID_TICKET,
                message != null && !message.isBlank() ? message : "Invalid ticket",
                null
        );
    }

    public String getOutcome() {
        return outcome;
    }

    public String getMessage() {
        return message;
    }

    public TicketResponse getTicket() {
        return ticket;
    }
}
