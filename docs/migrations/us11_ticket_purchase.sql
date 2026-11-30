-- US-11: Ticket Purchase (Stripe Connect Destination Charges)
-- Run against existing PostgreSQL databases BEFORE starting the updated Spring Boot app.

BEGIN;

-- 1. Add Stripe Connect organizer fields to users
ALTER TABLE users
    ADD COLUMN IF NOT EXISTS stripe_account_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS stripe_charges_enabled BOOLEAN NOT NULL DEFAULT FALSE;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_stripe_account_id
    ON users (stripe_account_id)
    WHERE stripe_account_id IS NOT NULL;

-- 2. Migrate events.price (NUMERIC(10,2)) -> events.price_cents (BIGINT)
ALTER TABLE events
    ADD COLUMN IF NOT EXISTS price_cents BIGINT;

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'events' AND column_name = 'price'
    ) THEN
        UPDATE events
        SET price_cents = ROUND(price * 100)::BIGINT
        WHERE price_cents IS NULL;

        ALTER TABLE events DROP COLUMN price;
    END IF;
END $$;

UPDATE events SET price_cents = 0 WHERE price_cents IS NULL;
ALTER TABLE events ALTER COLUMN price_cents SET DEFAULT 0;
ALTER TABLE events ALTER COLUMN price_cents SET NOT NULL;

-- 3. Create ticket_orders table for atomic capacity holds & Stripe Checkout tracking
CREATE TABLE IF NOT EXISTS ticket_orders (
    id                            BIGSERIAL PRIMARY KEY,
    event_id                      BIGINT       NOT NULL REFERENCES events(id),
    buyer_id                      BIGINT       NOT NULL REFERENCES users(id),
    quantity                      INTEGER      NOT NULL CHECK (quantity >= 1),
    unit_price_cents              BIGINT       NOT NULL CHECK (unit_price_cents >= 0),
    total_amount_cents            BIGINT       NOT NULL CHECK (total_amount_cents >= 0),
    application_fee_cents         BIGINT       NOT NULL CHECK (application_fee_cents >= 0),
    currency                      VARCHAR(10)  NOT NULL,
    status                        VARCHAR(30)  NOT NULL,
    stripe_checkout_session_id    VARCHAR(255) UNIQUE,
    stripe_payment_intent_id      VARCHAR(255),
    stripe_destination_account_id VARCHAR(255),
    expires_at                    TIMESTAMPTZ,
    created_at                    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    completed_at                  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ticket_orders_event_status
    ON ticket_orders (event_id, status);
CREATE INDEX IF NOT EXISTS idx_ticket_orders_buyer_id
    ON ticket_orders (buyer_id);

-- 4. Link tickets to ticket_orders (nullable for legacy / free RSVP tickets)
ALTER TABLE tickets
    ADD COLUMN IF NOT EXISTS order_id BIGINT REFERENCES ticket_orders(id);

CREATE INDEX IF NOT EXISTS idx_tickets_order_id
    ON tickets (order_id);

COMMIT;
