package com.example.Openfest.controller;

import com.example.Openfest.dto.GateCheckInRequest;
import com.example.Openfest.dto.GateCheckInResponse;
import com.example.Openfest.dto.TicketResponse;
import com.example.Openfest.service.TicketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private final TicketService ticketService;

    public TicketController(TicketService ticketService) {
        this.ticketService = ticketService;
    }

    @GetMapping("/my-tickets")
    public ResponseEntity<List<TicketResponse>> getMyTickets(Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        List<TicketResponse> tickets = ticketService.getMyTickets(authenticatedEmail);
        return ResponseEntity.ok(tickets);
    }

    @GetMapping("/{ticketCode}")
    public ResponseEntity<TicketResponse> getTicketByCode(
            @PathVariable String ticketCode,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        TicketResponse ticket = ticketService.getMyTicketByCode(ticketCode, authenticatedEmail);
        return ResponseEntity.ok(ticket);
    }

    @PostMapping("/issue/{eventId}")
    public ResponseEntity<TicketResponse> issueTicket(
            @PathVariable Long eventId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        TicketResponse ticket = ticketService.issueTicket(eventId, authenticatedEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(ticket);
    }

    @PatchMapping("/{ticketCode}/cancel")
    public ResponseEntity<TicketResponse> cancelTicket(
            @PathVariable String ticketCode,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        TicketResponse cancelled = ticketService.cancelMyTicket(ticketCode, authenticatedEmail);
        return ResponseEntity.ok(cancelled);
    }

    @DeleteMapping("/{ticketCode}")
    public ResponseEntity<Void> deleteTicket(
            @PathVariable String ticketCode,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        ticketService.deleteMyTicket(ticketCode, authenticatedEmail);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<TicketResponse>> getEventTicketsForGate(
            @PathVariable Long eventId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        List<TicketResponse> tickets = ticketService.getEventTicketsForGate(eventId, authenticatedEmail);
        return ResponseEntity.ok(tickets);
    }

    @PostMapping("/check-in")
    public ResponseEntity<GateCheckInResponse> checkInTicket(
            @Valid @RequestBody GateCheckInRequest request,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        GateCheckInResponse response = ticketService.checkInTicket(
                request.getEventId(),
                request.getTicketCode(),
                authenticatedEmail
        );

        if (GateCheckInResponse.OUTCOME_INVALID_TICKET.equals(response.getOutcome())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
        }
        if (GateCheckInResponse.OUTCOME_ALREADY_CHECKED_IN.equals(response.getOutcome())
                || GateCheckInResponse.OUTCOME_CANCELLED.equals(response.getOutcome())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
        }

        return ResponseEntity.ok(response);
    }
}
