package com.example.Openfest.controller;

import com.example.Openfest.service.StripeWebhookService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.Map;

@RestController
@RequestMapping("/api/webhooks")
public class StripeWebhookController {

    private final StripeWebhookService stripeWebhookService;

    public StripeWebhookController(StripeWebhookService stripeWebhookService) {
        this.stripeWebhookService = stripeWebhookService;
    }

    @PostMapping("/stripe")
    public ResponseEntity<Map<String, Boolean>> handleStripeWebhook(
            @RequestBody byte[] rawBody,
            @RequestHeader(value = "Stripe-Signature", required = false) String signatureHeader) {
        String rawPayload = new String(rawBody, StandardCharsets.UTF_8);
        stripeWebhookService.handleWebhook(rawPayload, signatureHeader);
        return ResponseEntity.ok(Map.of("received", true));
    }
}
