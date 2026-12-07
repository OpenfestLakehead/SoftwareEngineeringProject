
package com.example.Openfest.service;

import com.example.Openfest.entity.*;
import com.example.Openfest.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class PaymentOrderService {

    private static final Logger logger =
            LoggerFactory.getLogger(PaymentOrderService.class);

    private final TicketOrderRepository orderRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final TicketService ticketService;
    private final PaymentEmailService paymentEmailService;

    @Value("${stripe.currency}")
    private String currency;

    public PaymentOrderService(
            TicketOrderRepository orderRepository,
            EventRepository eventRepository,
            UserRepository userRepository,
            TicketRepository ticketRepository,
            TicketService ticketService,
            PaymentEmailService paymentEmailService) {

        this.orderRepository = orderRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.ticketService = ticketService;
        this.paymentEmailService = paymentEmailService;
    }

    @Transactional
    public TicketOrder createOrder(Long eventId, String email) {

        User attendee = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new IllegalStateException("Event is not available");
        }

        if (event.getPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalStateException("This is a free event");
        }

        if (event.getCreator().getId().equals(attendee.getId())) {
            throw new IllegalStateException(
                    "You cannot purchase a ticket for your own event");
        }

        // Reuse an existing pending order instead of creating a duplicate.
        TicketOrder existingOrder =
                orderRepository.findPendingOrderForUpdate(
                        eventId,
                        attendee.getId(),
                        OrderStatus.PENDING
                ).orElse(null);

        if (existingOrder != null) {
            return existingOrder;
        }

        boolean hasTicket = ticketRepository
                .findByEventIdAndAttendeeId(eventId, attendee.getId())
                .filter(ticket ->
                        ticket.getStatus() != TicketStatus.CANCELLED)
                .isPresent();

        if (hasTicket) {
            throw new IllegalStateException("You already have a ticket");
        }

        if (orderRepository.existsByEventIdAndAttendeeIdAndStatus(
                eventId, attendee.getId(), OrderStatus.CONFIRMED)) {
            throw new IllegalStateException(
                    "You already purchased a ticket");
        }

        long issuedTickets = ticketRepository.countByEventIdAndStatusNot(
                eventId, TicketStatus.CANCELLED);

        long pendingOrders = orderRepository.countByEventIdAndStatus(
                eventId, OrderStatus.PENDING);

        if (issuedTickets + pendingOrders >= event.getCapacity()) {
            throw new IllegalStateException("No tickets available");
        }

        BigDecimal amount = event.getPrice();
        BigDecimal platformFee = calculatePlatformFee(amount);

        TicketOrder order = new TicketOrder(
                event, attendee, amount, platformFee);

        return orderRepository.save(order);
    }

    @Transactional
    public void saveCheckoutSession(Long orderId, String sessionId) {

        TicketOrder order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Order not found"));

        if (sessionId == null || sessionId.isBlank()) {
            throw new IllegalArgumentException("Invalid Stripe session");
        }

        if (sessionId.equals(order.getStripeSessionId())) {
            return;
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new IllegalStateException("Order is not pending");
        }

        if (order.getStripeSessionId() != null) {
            throw new IllegalStateException(
                    "Order already has a checkout session");
        }

        order.setStripeSessionId(sessionId);
        orderRepository.save(order);
    }

    @Transactional
    public void markOrderFailed(Long orderId) {

        TicketOrder order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Order not found"));

        if (order.getStatus() == OrderStatus.PENDING
                && order.getStripeSessionId() == null) {

            order.setStatus(OrderStatus.FAILED);
            orderRepository.save(order);
        }
    }

    @Transactional
    public void confirmPayment(
            Long orderId,
            String sessionId,
            Long amountPaid,
            String paymentCurrency,
            String paymentStatus) {

        TicketOrder order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Order not found"));

        if (!"paid".equals(paymentStatus)) {
            throw new IllegalStateException("Payment is not completed");
        }

        if (sessionId == null
                || !sessionId.equals(order.getStripeSessionId())) {
            throw new IllegalStateException("Stripe session does not match");
        }

        long expectedAmount = order.getAmount()
                .movePointRight(2)
                .longValueExact();

        if (amountPaid == null || amountPaid != expectedAmount) {
            throw new IllegalStateException("Payment amount does not match");
        }

        if (!currency.equalsIgnoreCase(paymentCurrency)) {
            throw new IllegalStateException("Payment currency does not match");
        }

        if (order.getStatus() == OrderStatus.CONFIRMED) {
            return;
        }

        if (order.getStatus() != OrderStatus.PENDING) {
            throw new IllegalStateException("Order is not pending");
        }

        Event event = eventRepository
                .findByIdForUpdate(order.getEvent().getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Event not found"));

        Ticket ticket = ticketService.issuePaidTicket(
                event, order.getAttendee());

        order.markConfirmed();
        orderRepository.save(order);

        String attendeeEmail = order.getAttendee().getEmail();
        String eventTitle = event.getTitle();
        String amount = order.getAmount().toPlainString();
        String ticketReference = ticket.getTicketCode();

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {

                    @Override
                    public void afterCommit() {
                        try {
                            paymentEmailService.sendPaymentConfirmation(
                                    attendeeEmail,
                                    eventTitle,
                                    amount,
                                    ticketReference
                            );

                            logger.info(
                                    "Payment confirmation email sent for order {}",
                                    orderId);

                        } catch (RuntimeException e) {
                            logger.warn(
                                    "Confirmation email failed for order {}: {}",
                                    orderId,
                                    e.getClass().getSimpleName());
                        }
                    }
                });
    }

    @Transactional
    public void expireOrder(Long orderId, String sessionId) {

        TicketOrder order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Order not found"));

        if (sessionId == null
                || !sessionId.equals(order.getStripeSessionId())) {
            throw new IllegalStateException("Stripe session does not match");
        }

        if (order.getStatus() == OrderStatus.PENDING) {
            order.setStatus(OrderStatus.EXPIRED);
            orderRepository.save(order);
        }
    }

    private BigDecimal calculatePlatformFee(BigDecimal amount) {
        return amount.multiply(new BigDecimal("0.025"))
                .add(new BigDecimal("0.50"))
                .setScale(2, RoundingMode.HALF_UP);
    }
}
