package com.example.Openfest.dto;

import com.example.Openfest.entity.OrderStatus;

import java.time.Instant;
import java.util.List;

public class CheckoutSessionResponse {

    private Long orderId;
    private Long eventId;
    private Integer quantity;
    private Long unitPriceCents;
    private Long totalAmountCents;
    private Long applicationFeeCents;
    private String currency;
    private OrderStatus status;
    private boolean free;
    private String checkoutUrl;
    private String stripeCheckoutSessionId;
    private Instant expiresAt;
    private List<TicketResponse> tickets;

    public CheckoutSessionResponse() {
    }

    public CheckoutSessionResponse(
            Long orderId,
            Long eventId,
            Integer quantity,
            Long unitPriceCents,
            Long totalAmountCents,
            Long applicationFeeCents,
            String currency,
            OrderStatus status,
            boolean free,
            String checkoutUrl,
            String stripeCheckoutSessionId,
            Instant expiresAt,
            List<TicketResponse> tickets) {
        this.orderId = orderId;
        this.eventId = eventId;
        this.quantity = quantity;
        this.unitPriceCents = unitPriceCents;
        this.totalAmountCents = totalAmountCents;
        this.applicationFeeCents = applicationFeeCents;
        this.currency = currency;
        this.status = status;
        this.free = free;
        this.checkoutUrl = checkoutUrl;
        this.stripeCheckoutSessionId = stripeCheckoutSessionId;
        this.expiresAt = expiresAt;
        this.tickets = tickets;
    }

    public Long getOrderId() {
        return orderId;
    }

    public Long getEventId() {
        return eventId;
    }

    public Integer getQuantity() {
        return quantity;
    }

    public Long getUnitPriceCents() {
        return unitPriceCents;
    }

    public Long getTotalAmountCents() {
        return totalAmountCents;
    }

    public Long getApplicationFeeCents() {
        return applicationFeeCents;
    }

    public String getCurrency() {
        return currency;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public boolean isFree() {
        return free;
    }

    public String getCheckoutUrl() {
        return checkoutUrl;
    }

    public String getStripeCheckoutSessionId() {
        return stripeCheckoutSessionId;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public List<TicketResponse> getTickets() {
        return tickets;
    }
}
