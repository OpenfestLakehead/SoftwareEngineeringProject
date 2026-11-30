package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.TicketOrderRepository;
import com.example.Openfest.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class StripeWebhookServiceTest {

    private static final String WEBHOOK_SECRET = "whsec_test_openfest_secret_12345";

    @Mock
    private TicketOrderRepository ticketOrderRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TicketService ticketService;

    private StripeWebhookService stripeWebhookService;

    @BeforeEach
    void setUp() {
        StripeProperties properties = new StripeProperties();
        properties.setWebhookSecret(WEBHOOK_SECRET);
        StripeGateway realSignatureGateway = new StripeSdkGateway(properties);
        StripeWebhookTxService txService = new StripeWebhookTxService(
                ticketOrderRepository,
                userRepository,
                ticketService
        );
        stripeWebhookService = new StripeWebhookService(realSignatureGateway, txService);
    }

    private void setId(Object target, Long id) {
        try {
            Field idField = target.getClass().getDeclaredField("id");
            idField.setAccessible(true);
            idField.set(target, id);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private String signPayload(String payload, String secret, long timestampSeconds) throws Exception {
        String signedPayload = timestampSeconds + "." + payload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] raw = mac.doFinal(signedPayload.getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(raw.length * 2);
        for (byte b : raw) {
            hex.append(String.format("%02x", b));
        }
        return "t=" + timestampSeconds + ",v1=" + hex;
    }

    private TicketOrder createPendingOrder(Long orderId, String sessionId) {
        User organizer = new User("org@openfest.com", "hashed");
        setId(organizer, 1L);
        User buyer = new User("buyer@openfest.com", "hashed");
        setId(buyer, 2L);
        Event event = new Event(
                organizer, "Summer Jazz", "Desc", "Park", "Toronto",
                100, AgeRestriction.ALL_AGES, 2500L, EventStatus.PUBLISHED
        );
        setId(event, 10L);

        TicketOrder order = new TicketOrder(
                event, buyer, 2, 2500L, 5000L, 175L, "cad",
                OrderStatus.PENDING, "acct_123", Instant.now().plusSeconds(1800)
        );
        setId(order, orderId);
        order.setStripeCheckoutSessionId(sessionId);
        return order;
    }

    @Test
    void handleWebhook_InvalidSignature_ThrowsBadRequest() {
        String payload = """
                {
                  "id": "evt_1",
                  "object": "event",
                  "type": "checkout.session.completed",
                  "data": { "object": { "id": "cs_test_1", "object": "checkout.session" } }
                }
                """;

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> stripeWebhookService.handleWebhook(payload, "t=12345,v1=invalid_hmac")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verifyNoInteractions(ticketOrderRepository, ticketService, userRepository);
    }

    @Test
    void handleWebhook_CheckoutCompleted_TransitionsPendingToPaidAndIsIdempotent() throws Exception {
        TicketOrder order = createPendingOrder(50L, "cs_test_paid_1");

        when(ticketOrderRepository.findByStripeCheckoutSessionIdForUpdate("cs_test_paid_1"))
                .thenReturn(Optional.of(order));
        when(ticketOrderRepository.save(order)).thenReturn(order);

        String payload = """
                {
                  "id": "evt_completed_1",
                  "object": "event",
                  "api_version": "%s",
                  "type": "checkout.session.completed",
                  "data": {
                    "object": {
                      "id": "cs_test_paid_1",
                      "object": "checkout.session",
                      "payment_intent": "pi_test_999",
                      "payment_status": "paid"
                    }
                  }
                }
                """.formatted(com.stripe.Stripe.API_VERSION);
        String sig = signPayload(payload, WEBHOOK_SECRET, Instant.now().getEpochSecond());

        // First delivery: transitions PENDING -> PAID and issues tickets
        stripeWebhookService.handleWebhook(payload, sig);

        assertEquals(OrderStatus.PAID, order.getStatus());
        assertEquals("pi_test_999", order.getStripePaymentIntentId());
        assertNotNull(order.getCompletedAt());
        verify(ticketService, times(1)).issueTicketsForOrder(order);

        // Second duplicate delivery: idempotent no-op
        stripeWebhookService.handleWebhook(payload, sig);

        verify(ticketService, times(1)).issueTicketsForOrder(order);
        verify(ticketOrderRepository, times(1)).save(order);
    }

    @Test
    void handleWebhook_CheckoutExpired_ReleasesPendingOrderWithoutAffectingPaid() throws Exception {
        TicketOrder pendingOrder = createPendingOrder(60L, "cs_test_expired_1");
        when(ticketOrderRepository.findByStripeCheckoutSessionIdForUpdate("cs_test_expired_1"))
                .thenReturn(Optional.of(pendingOrder));

        String payload = """
                {
                  "id": "evt_expired_1",
                  "object": "event",
                  "api_version": "%s",
                  "type": "checkout.session.expired",
                  "data": {
                    "object": {
                      "id": "cs_test_expired_1",
                      "object": "checkout.session"
                    }
                  }
                }
                """.formatted(com.stripe.Stripe.API_VERSION);
        String sig = signPayload(payload, WEBHOOK_SECRET, Instant.now().getEpochSecond());

        stripeWebhookService.handleWebhook(payload, sig);

        assertEquals(OrderStatus.EXPIRED, pendingOrder.getStatus());
        verify(ticketOrderRepository, times(1)).save(pendingOrder);

        // Subsequent expired event on an already-PAID order must not revert PAID
        TicketOrder paidOrder = createPendingOrder(61L, "cs_test_paid_2");
        paidOrder.markPaid("pi_already_paid", Instant.now());
        when(ticketOrderRepository.findByStripeCheckoutSessionIdForUpdate("cs_test_paid_2"))
                .thenReturn(Optional.of(paidOrder));

        String paidPayload = payload.replace("cs_test_expired_1", "cs_test_paid_2");
        String paidSig = signPayload(paidPayload, WEBHOOK_SECRET, Instant.now().getEpochSecond());
        stripeWebhookService.handleWebhook(paidPayload, paidSig);

        assertEquals(OrderStatus.PAID, paidOrder.getStatus());
        verify(ticketOrderRepository, never()).save(paidOrder);
    }

    @Test
    void handleWebhook_AccountUpdated_SyncsStripeChargesEnabled() throws Exception {
        User organizer = new User("org@openfest.com", "hashed");
        organizer.setStripeAccountId("acct_sync_1");
        organizer.setStripeChargesEnabled(false);

        when(userRepository.findByStripeAccountId("acct_sync_1")).thenReturn(Optional.of(organizer));

        String payload = """
                {
                  "id": "evt_acct_1",
                  "object": "event",
                  "api_version": "%s",
                  "type": "account.updated",
                  "data": {
                    "object": {
                      "id": "acct_sync_1",
                      "object": "account",
                      "charges_enabled": true
                    }
                  }
                }
                """.formatted(com.stripe.Stripe.API_VERSION);
        String sig = signPayload(payload, WEBHOOK_SECRET, Instant.now().getEpochSecond());

        stripeWebhookService.handleWebhook(payload, sig);

        assertTrue(organizer.isStripeChargesEnabled());
        assertTrue(organizer.isStripePayoutReady());
        verify(userRepository, times(1)).save(organizer);
    }
}
