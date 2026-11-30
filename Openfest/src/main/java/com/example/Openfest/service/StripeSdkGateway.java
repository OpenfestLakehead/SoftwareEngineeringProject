package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.stripe.exception.SignatureVerificationException;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.checkout.Session;
import com.stripe.net.RequestOptions;
import com.stripe.net.Webhook;
import com.stripe.param.checkout.SessionCreateParams;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class StripeSdkGateway implements StripeGateway {

    private final StripeProperties stripeProperties;

    public StripeSdkGateway(StripeProperties stripeProperties) {
        this.stripeProperties = stripeProperties;
    }

    @Override
    public StripeCheckoutSessionResult createDestinationCheckoutSession(CreateStripeSessionCommand command)
            throws StripeException {
        String apiKey = stripeProperties.getApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Stripe payments are not configured"
            );
        }

        SessionCreateParams.LineItem.PriceData.ProductData productData =
                SessionCreateParams.LineItem.PriceData.ProductData.builder()
                        .setName(command.eventTitle())
                        .build();

        SessionCreateParams.LineItem.PriceData priceData =
                SessionCreateParams.LineItem.PriceData.builder()
                        .setCurrency(command.currency())
                        .setUnitAmount(command.unitPriceCents())
                        .setProductData(productData)
                        .build();

        SessionCreateParams.LineItem lineItem =
                SessionCreateParams.LineItem.builder()
                        .setQuantity(command.quantity().longValue())
                        .setPriceData(priceData)
                        .build();

        SessionCreateParams.PaymentIntentData paymentIntentData =
                SessionCreateParams.PaymentIntentData.builder()
                        .setApplicationFeeAmount(command.applicationFeeCents())
                        .setTransferData(
                                SessionCreateParams.PaymentIntentData.TransferData.builder()
                                        .setDestination(command.destinationAccountId())
                                        .build()
                        )
                        .putMetadata("orderId", String.valueOf(command.orderId()))
                        .putMetadata("eventId", String.valueOf(command.eventId()))
                        .putMetadata("buyerId", String.valueOf(command.buyerId()))
                        .build();

        SessionCreateParams params = SessionCreateParams.builder()
                .setMode(SessionCreateParams.Mode.PAYMENT)
                .setExpiresAt(command.expiresAtEpochSeconds())
                .setSuccessUrl(command.successUrl())
                .setCancelUrl(command.cancelUrl())
                .setClientReferenceId(String.valueOf(command.orderId()))
                .setCustomerEmail(command.buyerEmail())
                .addLineItem(lineItem)
                .setPaymentIntentData(paymentIntentData)
                .putMetadata("orderId", String.valueOf(command.orderId()))
                .putMetadata("eventId", String.valueOf(command.eventId()))
                .putMetadata("buyerId", String.valueOf(command.buyerId()))
                .build();

        RequestOptions requestOptions = RequestOptions.builder()
                .setApiKey(apiKey)
                .setIdempotencyKey("checkout-order-" + command.orderId())
                .build();

        Session session = Session.create(params, requestOptions);
        return new StripeCheckoutSessionResult(
                session.getId(),
                session.getPaymentIntent(),
                session.getUrl()
        );
    }

    @Override
    public void expireCheckoutSession(String sessionId) throws StripeException {
        String apiKey = stripeProperties.getApiKey();
        if (apiKey == null || apiKey.isBlank() || sessionId == null || sessionId.isBlank()) {
            return;
        }
        RequestOptions requestOptions = RequestOptions.builder()
                .setApiKey(apiKey)
                .build();
        Session session = Session.retrieve(sessionId, requestOptions);
        session.expire(requestOptions);
    }

    @Override
    public Event constructVerifiedWebhookEvent(String payload, String sigHeader)
            throws SignatureVerificationException {
        String webhookSecret = stripeProperties.getWebhookSecret();
        if (webhookSecret == null || webhookSecret.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Stripe webhook secret is not configured"
            );
        }
        return Webhook.constructEvent(payload, sigHeader, webhookSecret);
    }
}
