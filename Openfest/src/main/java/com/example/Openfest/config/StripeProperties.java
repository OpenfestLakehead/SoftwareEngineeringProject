package com.example.Openfest.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
@ConfigurationProperties(prefix = "stripe")
public class StripeProperties {

    private String apiKey = "";
    private String webhookSecret = "";
    private String currency = "cad";
    private long platformFeeBps = 250L;
    private long platformFeeFixedCents = 50L;
    private long minimumChargeCents = 50L;
    private long checkoutExpirationMinutes = 30L;
    private int maxTicketsPerOrder = 10;

    /**
     * Calculates the platform application fee in integer cents for a given order total.
     */
    public long calculateApplicationFeeCents(long totalAmountCents) {
        if (totalAmountCents <= 0L) {
            return 0L;
        }
        long percentFee = BigDecimal.valueOf(totalAmountCents)
                .multiply(BigDecimal.valueOf(platformFeeBps))
                .divide(BigDecimal.valueOf(10_000L), 0, RoundingMode.HALF_UP)
                .longValueExact();
        long combined = Math.addExact(percentFee, platformFeeFixedCents);
        return Math.min(Math.max(0L, combined), totalAmountCents);
    }

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey != null ? apiKey : "";
    }

    public String getWebhookSecret() {
        return webhookSecret;
    }

    public void setWebhookSecret(String webhookSecret) {
        this.webhookSecret = webhookSecret != null ? webhookSecret : "";
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = (currency != null && !currency.isBlank()) ? currency.trim().toLowerCase() : "cad";
    }

    public long getPlatformFeeBps() {
        return platformFeeBps;
    }

    public void setPlatformFeeBps(long platformFeeBps) {
        this.platformFeeBps = platformFeeBps;
    }

    public long getPlatformFeeFixedCents() {
        return platformFeeFixedCents;
    }

    public void setPlatformFeeFixedCents(long platformFeeFixedCents) {
        this.platformFeeFixedCents = platformFeeFixedCents;
    }

    public long getMinimumChargeCents() {
        return minimumChargeCents;
    }

    public void setMinimumChargeCents(long minimumChargeCents) {
        this.minimumChargeCents = minimumChargeCents;
    }

    public long getCheckoutExpirationMinutes() {
        return checkoutExpirationMinutes;
    }

    public void setCheckoutExpirationMinutes(long checkoutExpirationMinutes) {
        this.checkoutExpirationMinutes = checkoutExpirationMinutes;
    }

    public int getMaxTicketsPerOrder() {
        return maxTicketsPerOrder;
    }

    public void setMaxTicketsPerOrder(int maxTicketsPerOrder) {
        this.maxTicketsPerOrder = maxTicketsPerOrder;
    }
}
