package com.example.Openfest.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(
    name = "ticket_orders",
    indexes = {
        @Index(name = "idx_ticket_orders_checkout_session_id", columnList = "stripe_checkout_session_id", unique = true),
        @Index(name = "idx_ticket_orders_event_status", columnList = "event_id, status"),
        @Index(name = "idx_ticket_orders_buyer_id", columnList = "buyer_id")
    }
)
public class TicketOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "buyer_id", nullable = false)
    private User buyer;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "unit_price_cents", nullable = false)
    private Long unitPriceCents;

    @Column(name = "total_amount_cents", nullable = false)
    private Long totalAmountCents;

    @Column(name = "application_fee_cents", nullable = false)
    private Long applicationFeeCents;

    @Column(nullable = false, length = 10)
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private OrderStatus status;

    @Column(name = "stripe_checkout_session_id", unique = true, length = 255)
    private String stripeCheckoutSessionId;

    @Column(name = "stripe_payment_intent_id", length = 255)
    private String stripePaymentIntentId;

    @Column(name = "stripe_destination_account_id", length = 255)
    private String stripeDestinationAccountId;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "completed_at")
    private Instant completedAt;

    protected TicketOrder() {
        // Required by JPA
    }

    public TicketOrder(
            Event event,
            User buyer,
            Integer quantity,
            Long unitPriceCents,
            Long totalAmountCents,
            Long applicationFeeCents,
            String currency,
            OrderStatus status,
            String stripeDestinationAccountId,
            Instant expiresAt) {
        this.event = event;
        this.buyer = buyer;
        this.quantity = quantity;
        this.unitPriceCents = unitPriceCents;
        this.totalAmountCents = totalAmountCents;
        this.applicationFeeCents = applicationFeeCents;
        this.currency = currency;
        this.status = status;
        this.stripeDestinationAccountId = stripeDestinationAccountId;
        this.expiresAt = expiresAt;
        this.createdAt = Instant.now();
    }

    public Long getId() {
        return id;
    }

    public Event getEvent() {
        return event;
    }

    public User getBuyer() {
        return buyer;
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

    public void setStatus(OrderStatus status) {
        this.status = status;
    }

    public String getStripeCheckoutSessionId() {
        return stripeCheckoutSessionId;
    }

    public void setStripeCheckoutSessionId(String stripeCheckoutSessionId) {
        this.stripeCheckoutSessionId = stripeCheckoutSessionId;
    }

    public String getStripePaymentIntentId() {
        return stripePaymentIntentId;
    }

    public void setStripePaymentIntentId(String stripePaymentIntentId) {
        this.stripePaymentIntentId = stripePaymentIntentId;
    }

    public String getStripeDestinationAccountId() {
        return stripeDestinationAccountId;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getCompletedAt() {
        return completedAt;
    }

    public void markPaid(String paymentIntentId, Instant completedAt) {
        this.status = OrderStatus.PAID;
        if (paymentIntentId != null && !paymentIntentId.isBlank()) {
            this.stripePaymentIntentId = paymentIntentId;
        }
        this.completedAt = completedAt != null ? completedAt : Instant.now();
    }

    public void markExpired() {
        this.status = OrderStatus.EXPIRED;
    }

    public void markCancelled() {
        this.status = OrderStatus.CANCELLED;
    }
}
