package com.example.Openfest.controller;

import com.example.Openfest.entity.CreatorPayoutInfo;
import com.example.Openfest.service.CreatorPayoutService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/creator/payout")
public class CreatorPayoutController {

    private final CreatorPayoutService payoutService;

    public CreatorPayoutController(
            CreatorPayoutService payoutService) {
        this.payoutService = payoutService;
    }

    @GetMapping
    public ResponseEntity<?> getInformation(
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in first"));
        }

        try {
            CreatorPayoutInfo information =
                    payoutService.getInformation(
                            authentication.getName());

            if (information == null) {
                return ResponseEntity.ok(Map.of(
                        "configured", false));
            }

            return ResponseEntity.ok(Map.of(
                    "configured", true,
                    "fullName", information.getFullName(),
                    "interacEmail", information.getInteracEmail(),
                    "phoneNumber", information.getPhoneNumber() == null
                            ? "" : information.getPhoneNumber()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping
    public ResponseEntity<?> saveInformation(
            @RequestBody PayoutRequest request,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            return ResponseEntity.status(401)
                    .body(Map.of("message", "Please log in first"));
        }

        try {
            CreatorPayoutInfo information =
                    payoutService.saveInformation(
                            authentication.getName(),
                            request.fullName(),
                            request.interacEmail(),
                            request.phoneNumber());

            return ResponseEntity.ok(Map.of(
                    "configured", true,
                    "message", "Payout information saved successfully",
                    "fullName", information.getFullName(),
                    "interacEmail", information.getInteracEmail(),
                    "phoneNumber", information.getPhoneNumber() == null
                            ? "" : information.getPhoneNumber()));

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    public record PayoutRequest(
            String fullName,
            String interacEmail,
            String phoneNumber) {
    }
}