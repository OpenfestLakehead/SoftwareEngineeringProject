
package com.example.Openfest.controller;

import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.service.PaymentOrderService;
import com.example.Openfest.service.StripeCheckoutService;
import com.stripe.exception.StripeException;
import com.stripe.model.checkout.Session;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/checkout")
public class CheckoutController {

    private final PaymentOrderService paymentOrderService;
    private final StripeCheckoutService stripeCheckoutService;

    public CheckoutController(
            PaymentOrderService paymentOrderService,
            StripeCheckoutService stripeCheckoutService) {

        this.paymentOrderService = paymentOrderService;
        this.stripeCheckoutService = stripeCheckoutService;
    }

    @PostMapping("/{eventId}")
    public ResponseEntity<?> checkout(
            @PathVariable Long eventId,
            Authentication authentication) {

        if (authentication == null
                || !authentication.isAuthenticated()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Please log in first"));
        }

        if (!stripeCheckoutService.isConfigured()) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of("message", "Payment service is unavailable"));
        }

        TicketOrder order;

        try {
            order = paymentOrderService.createOrder(
                    eventId, authentication.getName());

        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));

        } catch (IllegalStateException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", e.getMessage()));
        }

        try {
            if (order.getStripeSessionId() != null) {

                Session existingSession =
                        stripeCheckoutService.retrieveCheckoutSession(
                                order.getStripeSessionId());

                if ("paid".equals(existingSession.getPaymentStatus())) {

                    paymentOrderService.confirmPayment(
                            order.getId(),
                            existingSession.getId(),
                            existingSession.getAmountTotal(),
                            existingSession.getCurrency(),
                            existingSession.getPaymentStatus()
                    );

                    return ResponseEntity.ok(Map.of(
                            "message",
                            "Payment recovered successfully. Check My Tickets."
                    ));
                }

                if ("expired".equals(existingSession.getStatus())) {

                    paymentOrderService.expireOrder(
                            order.getId(),
                            existingSession.getId());

                    return ResponseEntity.status(HttpStatus.CONFLICT)
                            .body(Map.of(
                                    "message",
                                    "Previous checkout expired. Please try again."
                            ));
                }

                if (existingSession.getUrl() != null) {
                    return ResponseEntity.ok(Map.of(
                            "orderId", order.getId(),
                            "checkoutUrl", existingSession.getUrl()
                    ));
                }
            }

            Session session =
                    stripeCheckoutService.createCheckoutSession(order);

            paymentOrderService.saveCheckoutSession(
                    order.getId(), session.getId());

            return ResponseEntity.ok(Map.of(
                    "orderId", order.getId(),
                    "checkoutUrl", session.getUrl()
            ));

        } catch (StripeException e) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Map.of(
                            "message",
                            "Unable to retrieve or create payment session"
                    ));
        }
    }
}
