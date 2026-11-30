package com.example.Openfest.config;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class StripePropertiesTest {

    @Test
    void calculateApplicationFeeCents_AppliesDefaultPercentPlusFixedCents() {
        StripeProperties properties = new StripeProperties();
        assertEquals(250L, properties.getPlatformFeeBps());
        assertEquals(50L, properties.getPlatformFeeFixedCents());
        assertEquals("cad", properties.getCurrency());

        // $20.00 (2000c) -> 2.5% = 50c + 50c fixed = 100c
        assertEquals(100L, properties.calculateApplicationFeeCents(2000L));

        // $15.50 (1550c) -> 2.5% = 38.75 -> rounds HALF_UP to 39c + 50c fixed = 89c
        assertEquals(89L, properties.calculateApplicationFeeCents(1550L));

        // $50.00 (5000c) -> 2.5% = 125c + 50c fixed = 175c
        assertEquals(175L, properties.calculateApplicationFeeCents(5000L));
    }

    @Test
    void calculateApplicationFeeCents_HandlesZeroAndCapsAtTotalAmount() {
        StripeProperties properties = new StripeProperties();

        assertEquals(0L, properties.calculateApplicationFeeCents(0L));
        assertEquals(0L, properties.calculateApplicationFeeCents(-100L));

        // $0.50 (50c) -> 2.5% (1c) + 50c fixed = 51c, capped at 50c total
        assertEquals(50L, properties.calculateApplicationFeeCents(50L));
    }
}
