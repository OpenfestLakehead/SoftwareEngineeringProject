package com.example.Openfest.controller;

import com.example.Openfest.dto.CheckoutSessionResponse;
import com.example.Openfest.dto.CreateCheckoutSessionRequest;
import com.example.Openfest.dto.OrderStatusResponse;
import com.example.Openfest.service.CheckoutService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/checkout")
public class CheckoutController {

    private final CheckoutService checkoutService;

    public CheckoutController(CheckoutService checkoutService) {
        this.checkoutService = checkoutService;
    }

    @PostMapping("/sessions")
    public ResponseEntity<CheckoutSessionResponse> createCheckoutSession(
            @Valid @RequestBody CreateCheckoutSessionRequest request,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        CheckoutSessionResponse response = checkoutService.createCheckoutSession(request, authenticatedEmail);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/orders/by-session/{sessionId}")
    public ResponseEntity<OrderStatusResponse> getOrderBySessionId(
            @PathVariable String sessionId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        OrderStatusResponse response = checkoutService.getOrderBySessionId(sessionId, authenticatedEmail);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/orders/{orderId}")
    public ResponseEntity<OrderStatusResponse> getOrderById(
            @PathVariable Long orderId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        OrderStatusResponse response = checkoutService.getOrderById(orderId, authenticatedEmail);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/orders/{orderId}/cancel")
    public ResponseEntity<OrderStatusResponse> cancelPendingOrder(
            @PathVariable Long orderId,
            Authentication authentication) {
        String authenticatedEmail = authentication != null ? authentication.getName() : null;
        OrderStatusResponse response = checkoutService.cancelPendingOrder(orderId, authenticatedEmail);
        return ResponseEntity.ok(response);
    }
}
