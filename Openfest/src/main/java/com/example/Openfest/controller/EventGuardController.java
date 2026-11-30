package com.example.Openfest.controller;

import com.example.Openfest.dto.EventGuardRequest;
import com.example.Openfest.dto.EventGuardResponse;
import com.example.Openfest.dto.EventResponse;
import com.example.Openfest.service.EventGuardService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
public class EventGuardController {

    private final EventGuardService eventGuardService;

    public EventGuardController(EventGuardService eventGuardService) {
        this.eventGuardService = eventGuardService;
    }

    @GetMapping("/gate-access")
    public ResponseEntity<List<EventResponse>> getGateAccessibleEvents(Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(eventGuardService.getGateAccessibleEvents(authenticatedEmail));
    }

    @GetMapping("/{eventId}/guards")
    public ResponseEntity<List<EventGuardResponse>> getGuardsForEvent(
            @PathVariable Long eventId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(eventGuardService.getGuardsForEvent(eventId, authenticatedEmail));
    }

    @PostMapping("/{eventId}/guards")
    public ResponseEntity<EventGuardResponse> addGuard(
            @PathVariable Long eventId,
            @Valid @RequestBody EventGuardRequest request,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        EventGuardResponse created = eventGuardService.addGuard(eventId, request.getEmail(), authenticatedEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/{eventId}/guards/{guardId}")
    public ResponseEntity<Void> removeGuard(
            @PathVariable Long eventId,
            @PathVariable Long guardId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        eventGuardService.removeGuard(eventId, guardId, authenticatedEmail);
        return ResponseEntity.noContent().build();
    }
}
