package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.Ticket;
import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.entity.TicketStatus;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.TicketOrderRepository;
import com.example.Openfest.repository.TicketRepository;
import com.example.Openfest.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

@Service
public class CheckoutReservationTxService {

    public record ReservationOutcome(
            TicketOrder order,
            boolean free,
            List<Ticket> freeTickets,
            String eventTitle,
            String buyerEmail,
            String organizerStripeAccountId
    ) {
        public static ReservationOutcome free(TicketOrder order, List<Ticket> tickets) {
            return new ReservationOutcome(
                    order,
                    true,
                    tickets,
                    order.getEvent() != null ? order.getEvent().getTitle() : null,
                    order.getBuyer() != null ? order.getBuyer().getEmail() : null,
                    null
            );
        }

        public static ReservationOutcome paid(
                TicketOrder order,
                String eventTitle,
                String buyerEmail,
                String organizerStripeAccountId) {
            return new ReservationOutcome(
                    order,
                    false,
                    List.of(),
                    eventTitle,
                    buyerEmail,
                    organizerStripeAccountId
            );
        }
    }

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final TicketRepository ticketRepository;
    private final TicketOrderRepository ticketOrderRepository;
    private final TicketService ticketService;
    private final StripeProperties stripeProperties;

    public CheckoutReservationTxService(
            EventRepository eventRepository,
            UserRepository userRepository,
            TicketRepository ticketRepository,
            TicketOrderRepository ticketOrderRepository,
            TicketService ticketService,
            StripeProperties stripeProperties) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.ticketRepository = ticketRepository;
        this.ticketOrderRepository = ticketOrderRepository;
        this.ticketService = ticketService;
        this.stripeProperties = stripeProperties;
    }

    @Transactional
    public ReservationOutcome reserveForCheckout(
            Long eventId,
            Integer quantity,
            String authenticatedEmail,
            Instant holdExpiresAt) {

        User buyer = requireUser(authenticatedEmail);

        if (quantity == null || quantity < 1 || quantity > stripeProperties.getMaxTicketsPerOrder()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Quantity must be between 1 and " + stripeProperties.getMaxTicketsPerOrder()
            );
        }

        Event event = eventRepository.findByIdForUpdate(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        if (event.getStatus() != EventStatus.PUBLISHED) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This event is not open for ticket purchase"
            );
        }

        Instant now = Instant.now();
        ticketOrderRepository.expireStalePendingOrders(eventId, now);

        long activeTickets = ticketRepository.countByEventIdAndStatusNot(eventId, TicketStatus.CANCELLED);
        long activeHolds = ticketOrderRepository.sumActiveHeldQuantity(eventId, OrderStatus.PENDING, now);
        long capacity = event.getCapacity() != null ? event.getCapacity().longValue() : 0L;
        long available = capacity - activeTickets - activeHolds;

        if (available < quantity) {
            String message = available <= 0
                    ? "This event is sold out"
                    : "Only " + available + " ticket(s) remaining for this event";
            throw new ResponseStatusException(HttpStatus.CONFLICT, message);
        }

        if (event.isFree()) {
            TicketOrder freeOrder = new TicketOrder(
                    event,
                    buyer,
                    quantity,
                    0L,
                    0L,
                    0L,
                    stripeProperties.getCurrency(),
                    OrderStatus.PAID,
                    null,
                    null
            );
            freeOrder.markPaid(null, now);
            TicketOrder savedOrder = ticketOrderRepository.save(freeOrder);
            List<Ticket> issuedTickets = ticketService.issueTicketsForOrder(savedOrder);
            return ReservationOutcome.free(savedOrder, issuedTickets);
        }

        User organizer = event.getCreator();
        if (organizer == null || !organizer.isStripePayoutReady()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Ticket checkout is unavailable because the event organizer has not completed Stripe payout onboarding"
            );
        }

        long unitPriceCents = event.getPriceCents();
        long totalAmountCents;
        try {
            totalAmountCents = Math.multiplyExact(unitPriceCents, quantity.longValue());
        } catch (ArithmeticException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order total exceeds maximum allowed amount");
        }

        if (totalAmountCents < stripeProperties.getMinimumChargeCents()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Paid order total must be at least " + stripeProperties.getMinimumChargeCents() + " cents"
            );
        }

        long applicationFeeCents = stripeProperties.calculateApplicationFeeCents(totalAmountCents);

        TicketOrder pendingOrder = new TicketOrder(
                event,
                buyer,
                quantity,
                unitPriceCents,
                totalAmountCents,
                applicationFeeCents,
                stripeProperties.getCurrency(),
                OrderStatus.PENDING,
                organizer.getStripeAccountId(),
                holdExpiresAt
        );

        TicketOrder savedOrder = ticketOrderRepository.save(pendingOrder);
        return ReservationOutcome.paid(
                savedOrder,
                event.getTitle(),
                buyer.getEmail(),
                organizer.getStripeAccountId()
        );
    }

    @Transactional
    public TicketOrder attachStripeSession(Long orderId, String sessionId, String paymentIntentId) {
        TicketOrder order = ticketOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        order.setStripeCheckoutSessionId(sessionId);
        if (paymentIntentId != null && !paymentIntentId.isBlank()) {
            order.setStripePaymentIntentId(paymentIntentId);
        }
        return ticketOrderRepository.save(order);
    }

    @Transactional
    public void markOrderCancelledOnStripeFailure(Long orderId) {
        ticketOrderRepository.findByIdForUpdate(orderId).ifPresent(order -> {
            if (order.getStatus() == OrderStatus.PENDING) {
                order.markCancelled();
                ticketOrderRepository.save(order);
            }
        });
    }

    @Transactional
    public TicketOrder markPendingOrderCancelled(Long orderId, Long buyerId) {
        TicketOrder order = ticketOrderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));

        if (order.getBuyer() == null || !order.getBuyer().getId().equals(buyerId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this order");
        }

        if (order.getStatus() == OrderStatus.PENDING) {
            order.markCancelled();
            order = ticketOrderRepository.save(order);
        }

        // Touch event fields inside Tx so response mapping works cleanly outside Tx
        if (order.getEvent() != null) {
            order.getEvent().getTitle();
            order.getEvent().getLocation();
        }
        return order;
    }

    private User requireUser(String email) {
        if (email == null || email.isBlank() || "anonymousUser".equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
