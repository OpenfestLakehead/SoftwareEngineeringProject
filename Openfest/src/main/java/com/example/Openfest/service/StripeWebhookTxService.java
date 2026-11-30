package com.example.Openfest.service;

import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.repository.TicketOrderRepository;
import com.example.Openfest.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;

@Service
public class StripeWebhookTxService {

    private static final Logger log = LoggerFactory.getLogger(StripeWebhookTxService.class);

    private final TicketOrderRepository ticketOrderRepository;
    private final UserRepository userRepository;
    private final TicketService ticketService;

    public StripeWebhookTxService(
            TicketOrderRepository ticketOrderRepository,
            UserRepository userRepository,
            TicketService ticketService) {
        this.ticketOrderRepository = ticketOrderRepository;
        this.userRepository = userRepository;
        this.ticketService = ticketService;
    }

    @Transactional
    public void fulfillCompletedCheckout(String sessionId, String paymentIntentId, String paymentStatus) {
        if (sessionId == null || sessionId.isBlank()) {
            return;
        }
        if (!"paid".equalsIgnoreCase(paymentStatus)) {
            log.info("Ignoring checkout.session.completed for session {} with payment_status={}", sessionId, paymentStatus);
            return;
        }

        Optional<TicketOrder> orderOpt = ticketOrderRepository.findByStripeCheckoutSessionIdForUpdate(sessionId);
        if (orderOpt.isEmpty()) {
            log.warn("Received checkout.session.completed for unknown checkoutSessionId={}", sessionId);
            return;
        }

        TicketOrder order = orderOpt.get();
        if (order.getStatus() == OrderStatus.PAID) {
            log.debug("Order {} already PAID for session {} — skipping duplicate fulfillment", order.getId(), sessionId);
            return;
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            log.warn("Received checkout.session.completed for order {} in non-PENDING status={}",
                    order.getId(), order.getStatus());
            return;
        }

        order.markPaid(paymentIntentId, Instant.now());
        TicketOrder savedOrder = ticketOrderRepository.save(order);
        ticketService.issueTicketsForOrder(savedOrder);
    }

    @Transactional
    public void expireCheckoutOrder(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) {
            return;
        }

        Optional<TicketOrder> orderOpt = ticketOrderRepository.findByStripeCheckoutSessionIdForUpdate(sessionId);
        if (orderOpt.isEmpty()) {
            log.warn("Received checkout.session.expired for unknown checkoutSessionId={}", sessionId);
            return;
        }

        TicketOrder order = orderOpt.get();
        if (order.getStatus() == OrderStatus.PENDING) {
            order.markExpired();
            ticketOrderRepository.save(order);
        }
    }

    @Transactional
    public void syncConnectedAccount(String stripeAccountId, boolean chargesEnabled) {
        if (stripeAccountId == null || stripeAccountId.isBlank()) {
            return;
        }

        userRepository.findByStripeAccountId(stripeAccountId).ifPresent(user -> {
            user.setStripeChargesEnabled(chargesEnabled);
            userRepository.save(user);
        });
    }
}
