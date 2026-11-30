package com.example.Openfest.dto;

import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketOrder;

import java.time.Instant;
import java.util.List;

public class OrderStatusResponse {

    private Long orderId;
    private Long eventId;
    private String eventTitle;
    private String eventLocation;
    private Integer quantity;
    private Long unitPriceCents;
    private Long totalAmountCents;
    private Long applicationFeeCents;
    private String currency;
    private OrderStatus status;
    private String stripeCheckoutSessionId;
    private String stripePaymentIntentId;
    private Instant createdAt;
    private Instant expiresAt;
    private Instant completedAt;
    private List<TicketResponse> tickets;

    public OrderStatusResponse() {
    }

    public static OrderStatusResponse fromEntity(TicketOrder order, List<TicketResponse> tickets) {
        OrderStatusResponse response = new OrderStatusResponse();
        response.orderId = order.getId();
        Event event = order.getEvent();
        if (event != null) {
            response.eventId = event.getId();
            response.eventTitle = event.getTitle();
            response.eventLocation = event.getLocation();
        }
        response.quantity = order.getQuantity();
        response.unitPriceCents = order.getUnitPriceCents();
        response.totalAmountCents = order.getTotalAmountCents();
        response.applicationFeeCents = order.getApplicationFeeCents();
        response.currency = order.getCurrency();
        response.status = order.getStatus();
        response.stripeCheckoutSessionId = order.getStripeCheckoutSessionId();
        response.stripePaymentIntentId = order.getStripePaymentIntentId();
        response.createdAt = order.getCreatedAt();
        response.expiresAt = order.getExpiresAt();
        response.completedAt = order.getCompletedAt();
        response.tickets = tickets != null ? tickets : List.of();
        return response;
    }

    public Long getOrderId() {
        return orderId;
    }

    public Long getEventId() {
        return eventId;
    }

    public String getEventTitle() {
        return eventTitle;
    }

    public String getEventLocation() {
        return eventLocation;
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

    public String getStripeCheckoutSessionId() {
        return stripeCheckoutSessionId;
    }

    public String getStripePaymentIntentId() {
        return stripePaymentIntentId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public List<TicketResponse> getTickets() {
        return tickets;
    }
}
