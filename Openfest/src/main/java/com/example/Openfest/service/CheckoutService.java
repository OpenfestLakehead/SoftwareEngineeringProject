package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.example.Openfest.dto.CheckoutSessionResponse;
import com.example.Openfest.dto.CreateCheckoutSessionRequest;
import com.example.Openfest.dto.OrderStatusResponse;
import com.example.Openfest.dto.TicketResponse;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.TicketOrderRepository;
import com.example.Openfest.repository.TicketRepository;
import com.example.Openfest.repository.UserRepository;
import com.example.Openfest.service.CheckoutReservationTxService.ReservationOutcome;
import com.example.Openfest.service.StripeGateway.CreateStripeSessionCommand;
import com.example.Openfest.service.StripeGateway.StripeCheckoutSessionResult;
import com.stripe.exception.StripeException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

@Service
public class CheckoutService {

    private static final Logger log = LoggerFactory.getLogger(CheckoutService.class);
    private static final long STRIPE_EXPIRATION_SKEW_BUFFER_SECONDS = 30L;
    private static final long LOCAL_HOLD_GRACE_SECONDS = 120L;

    private final CheckoutReservationTxService reservationTxService;
    private final TicketOrderRepository ticketOrderRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final StripeGateway stripeGateway;
    private final StripeProperties stripeProperties;
    private final String frontendUrl;

    public CheckoutService(
            CheckoutReservationTxService reservationTxService,
            TicketOrderRepository ticketOrderRepository,
            TicketRepository ticketRepository,
            UserRepository userRepository,
            StripeGateway stripeGateway,
            StripeProperties stripeProperties,
            @Value("${app.frontend-url:http://localhost:3000}") String frontendUrl) {
        this.reservationTxService = reservationTxService;
        this.ticketOrderRepository = ticketOrderRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.stripeGateway = stripeGateway;
        this.stripeProperties = stripeProperties;
        this.frontendUrl = trimTrailingSlash(frontendUrl);
    }

    public CheckoutSessionResponse createCheckoutSession(
            CreateCheckoutSessionRequest request,
            String authenticatedEmail) {

        long expirationMinutes = Math.max(30L, stripeProperties.getCheckoutExpirationMinutes());
        Instant stripeExpiresAt = Instant.now()
                .plus(Duration.ofMinutes(expirationMinutes))
                .plusSeconds(STRIPE_EXPIRATION_SKEW_BUFFER_SECONDS);
        Instant holdExpiresAt = stripeExpiresAt.plusSeconds(LOCAL_HOLD_GRACE_SECONDS);

        ReservationOutcome outcome = reservationTxService.reserveForCheckout(
                request.getEventId(),
                request.getQuantity(),
                authenticatedEmail,
                holdExpiresAt
        );

        TicketOrder order = outcome.order();
        if (outcome.free()) {
            List<TicketResponse> ticketDtos = outcome.freeTickets().stream()
                    .map(TicketResponse::fromEntity)
                    .toList();
            return new CheckoutSessionResponse(
                    order.getId(),
                    request.getEventId(),
                    order.getQuantity(),
                    order.getUnitPriceCents(),
                    order.getTotalAmountCents(),
                    order.getApplicationFeeCents(),
                    order.getCurrency(),
                    order.getStatus(),
                    true,
                    null,
                    null,
                    order.getExpiresAt(),
                    ticketDtos
            );
        }

        String successUrl = frontendUrl + "/checkout/success?session_id={CHECKOUT_SESSION_ID}";
        String cancelUrl = frontendUrl + "/checkout/cancel?order_id=" + order.getId();

        CreateStripeSessionCommand command = new CreateStripeSessionCommand(
                order.getId(),
                request.getEventId(),
                order.getBuyer().getId(),
                outcome.eventTitle(),
                outcome.buyerEmail(),
                order.getCurrency(),
                order.getUnitPriceCents(),
                order.getQuantity(),
                order.getApplicationFeeCents(),
                outcome.organizerStripeAccountId(),
                stripeExpiresAt.getEpochSecond(),
                successUrl,
                cancelUrl
        );

        StripeCheckoutSessionResult sessionResult;
        try {
            sessionResult = stripeGateway.createDestinationCheckoutSession(command);
        } catch (ResponseStatusException ex) {
            reservationTxService.markOrderCancelledOnStripeFailure(order.getId());
            throw ex;
        } catch (StripeException ex) {
            log.error("Stripe Checkout session creation failed for order {}: {}", order.getId(), ex.getMessage());
            reservationTxService.markOrderCancelledOnStripeFailure(order.getId());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to initialize Stripe Checkout right now. Please try again."
            );
        } catch (RuntimeException ex) {
            log.error("Unexpected failure creating Stripe Checkout session for order {}", order.getId(), ex);
            reservationTxService.markOrderCancelledOnStripeFailure(order.getId());
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Unable to initialize Stripe Checkout right now. Please try again."
            );
        }

        TicketOrder updatedOrder = reservationTxService.attachStripeSession(
                order.getId(),
                sessionResult.sessionId(),
                sessionResult.paymentIntentId()
        );

        return new CheckoutSessionResponse(
                updatedOrder.getId(),
                request.getEventId(),
                updatedOrder.getQuantity(),
                updatedOrder.getUnitPriceCents(),
                updatedOrder.getTotalAmountCents(),
                updatedOrder.getApplicationFeeCents(),
                updatedOrder.getCurrency(),
                updatedOrder.getStatus(),
                false,
                sessionResult.url(),
                updatedOrder.getStripeCheckoutSessionId(),
                updatedOrder.getExpiresAt(),
                List.of()
        );
    }

    @Transactional(readOnly = true)
    public OrderStatusResponse getOrderBySessionId(String sessionId, String authenticatedEmail) {
        User buyer = requireUser(authenticatedEmail);
        if (sessionId == null || sessionId.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Checkout session ID is required");
        }

        TicketOrder order = ticketOrderRepository.findByStripeCheckoutSessionId(sessionId.trim())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        verifyOwnership(order, buyer);
        return toOrderStatusResponse(order);
    }

    @Transactional(readOnly = true)
    public OrderStatusResponse getOrderById(Long orderId, String authenticatedEmail) {
        User buyer = requireUser(authenticatedEmail);
        TicketOrder order = ticketOrderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        verifyOwnership(order, buyer);
        return toOrderStatusResponse(order);
    }

    public OrderStatusResponse cancelPendingOrder(Long orderId, String authenticatedEmail) {
        User buyer = requireUser(authenticatedEmail);
        TicketOrder order = ticketOrderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        verifyOwnership(order, buyer);

        if (order.getStatus() == OrderStatus.PENDING
                && order.getStripeCheckoutSessionId() != null
                && !order.getStripeCheckoutSessionId().isBlank()) {
            try {
                stripeGateway.expireCheckoutSession(order.getStripeCheckoutSessionId());
            } catch (StripeException | ResponseStatusException ex) {
                log.warn("Could not expire Stripe session {} during cancel for order {}: {}",
                        order.getStripeCheckoutSessionId(), orderId, ex.getMessage());
            }
        }

        TicketOrder updatedOrder = reservationTxService.markPendingOrderCancelled(orderId, buyer.getId());
        return toOrderStatusResponse(updatedOrder);
    }

    private OrderStatusResponse toOrderStatusResponse(TicketOrder order) {
        List<TicketResponse> tickets = ticketRepository.findByOrderIdOrderByIdAsc(order.getId())
                .stream()
                .map(TicketResponse::fromEntity)
                .toList();
        return OrderStatusResponse.fromEntity(order, tickets);
    }

    private void verifyOwnership(TicketOrder order, User buyer) {
        if (order.getBuyer() == null || !order.getBuyer().getId().equals(buyer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to access this order");
        }
    }

    private User requireUser(String email) {
        if (email == null || email.isBlank() || "anonymousUser".equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private static String trimTrailingSlash(String url) {
        if (url == null || url.isBlank()) {
            return "http://localhost:3000";
        }
        String trimmed = url.trim();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed;
    }
}
