package com.example.Openfest.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private LocalDateTime createdAt;

    @Column(name = "stripe_account_id", unique = true, length = 255)
    private String stripeAccountId;

    @Column(name = "stripe_charges_enabled", nullable = false, columnDefinition = "BOOLEAN DEFAULT FALSE")
    private boolean stripeChargesEnabled = false;

    protected User() {
        // Required by JPA
    }

    public User(String email, String passwordHash) {
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public String getStripeAccountId() {
        return stripeAccountId;
    }

    public void setStripeAccountId(String stripeAccountId) {
        this.stripeAccountId = stripeAccountId;
    }

    public boolean isStripeChargesEnabled() {
        return stripeChargesEnabled;
    }

    public void setStripeChargesEnabled(boolean stripeChargesEnabled) {
        this.stripeChargesEnabled = stripeChargesEnabled;
    }

    public boolean isStripePayoutReady() {
        return stripeAccountId != null && !stripeAccountId.isBlank() && stripeChargesEnabled;
    }
}