package com.example.Openfest.service;

import com.stripe.exception.EventDataObjectDeserializationException;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.model.Account;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import com.stripe.model.StripeObject;
import com.stripe.model.checkout.Session;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StripeWebhookService {

    private static final Logger log = LoggerFactory.getLogger(StripeWebhookService.class);

    private final StripeGateway stripeGateway;
    private final StripeWebhookTxService webhookTxService;

    public StripeWebhookService(
            StripeGateway stripeGateway,
            StripeWebhookTxService webhookTxService) {
        this.stripeGateway = stripeGateway;
        this.webhookTxService = webhookTxService;
    }

    public void handleWebhook(String rawPayload, String sigHeader) {
        if (sigHeader == null || sigHeader.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing Stripe-Signature header");
        }
        if (rawPayload == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Missing webhook payload");
        }

        Event event;
        try {
            event = stripeGateway.constructVerifiedWebhookEvent(rawPayload, sigHeader);
        } catch (SignatureVerificationException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid Stripe signature", ex);
        }

        StripeObject stripeObject = extractEventObject(event);
        String eventType = event.getType();
        if (eventType == null) {
            return;
        }

        switch (eventType) {
            case "checkout.session.completed" -> {
                if (stripeObject instanceof Session session) {
                    webhookTxService.fulfillCompletedCheckout(
                            session.getId(),
                            session.getPaymentIntent(),
                            session.getPaymentStatus()
                    );
                }
            }
            case "checkout.session.expired" -> {
                if (stripeObject instanceof Session session) {
                    webhookTxService.expireCheckoutOrder(session.getId());
                }
            }
            case "account.updated" -> {
                if (stripeObject instanceof Account account) {
                    webhookTxService.syncConnectedAccount(
                            account.getId(),
                            Boolean.TRUE.equals(account.getChargesEnabled())
                    );
                }
            }
            default -> log.debug("Ignoring unhandled Stripe webhook event type={}", eventType);
        }
    }

    private StripeObject extractEventObject(Event event) {
        EventDataObjectDeserializer deserializer = event.getDataObjectDeserializer();
        if (event.getApiVersion() != null && deserializer.getObject().isPresent()) {
            return deserializer.getObject().get();
        }
        try {
            return deserializer.deserializeUnsafe();
        } catch (EventDataObjectDeserializationException ex) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to deserialize Stripe event payload",
                    ex
            );
        }
    }
}
