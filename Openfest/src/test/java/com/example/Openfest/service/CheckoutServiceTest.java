package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.example.Openfest.dto.CheckoutSessionResponse;
import com.example.Openfest.dto.CreateCheckoutSessionRequest;
import com.example.Openfest.dto.OrderStatusResponse;
import com.example.Openfest.entity.AgeRestriction;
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
import com.example.Openfest.service.StripeGateway.CreateStripeSessionCommand;
import com.example.Openfest.service.StripeGateway.StripeCheckoutSessionResult;
import com.stripe.exception.ApiConnectionException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Field;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CheckoutServiceTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private TicketOrderRepository ticketOrderRepository;

    @Mock
    private TicketService ticketService;

    @Mock
    private StripeGateway stripeGateway;

    private StripeProperties stripeProperties;
    private CheckoutReservationTxService reservationTxService;
    private CheckoutService checkoutService;

    @BeforeEach
    void setUp() {
        stripeProperties = new StripeProperties();
        reservationTxService = new CheckoutReservationTxService(
                eventRepository,
                userRepository,
                ticketRepository,
                ticketOrderRepository,
                ticketService,
                stripeProperties
        );
        checkoutService = new CheckoutService(
                reservationTxService,
                ticketOrderRepository,
                ticketRepository,
                userRepository,
                stripeGateway,
                stripeProperties,
                "http://localhost:3000/"
        );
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

    private User createUser(Long id, String email, String stripeAccountId, boolean chargesEnabled) {
        User user = new User(email, "hashed");
        setId(user, id);
        user.setStripeAccountId(stripeAccountId);
        user.setStripeChargesEnabled(chargesEnabled);
        return user;
    }

    private Event createEvent(Long id, User creator, long priceCents, int capacity, EventStatus status) {
        Event event = new Event(
                creator,
                "Harbor Summer Fest",
                "Live acoustic evening",
                "Marina Park",
                "Thunder Bay",
                capacity,
                AgeRestriction.ALL_AGES,
                priceCents,
                status
        );
        setId(event, id);
        return event;
    }

    @Test
    void createCheckoutSession_PaidEvent_UsesDbPricesConnectAccountAndFee() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", true);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2500L, 50, EventStatus.PUBLISHED);

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(event));
        when(ticketRepository.countByEventIdAndStatusNot(10L, TicketStatus.CANCELLED)).thenReturn(10L);
        when(ticketOrderRepository.sumActiveHeldQuantity(eq(10L), eq(OrderStatus.PENDING), any(Instant.class)))
                .thenReturn(5L);

        AtomicLong idSeq = new AtomicLong(100L);
        when(ticketOrderRepository.save(any(TicketOrder.class))).thenAnswer(inv -> {
            TicketOrder order = inv.getArgument(0);
            if (order.getId() == null) {
                setId(order, idSeq.getAndIncrement());
            }
            return order;
        });
        when(ticketOrderRepository.findByIdForUpdate(100L)).thenAnswer(inv -> {
            TicketOrder order = new TicketOrder(
                    event, buyer, 2, 2500L, 5000L, 175L, "cad", OrderStatus.PENDING, "acct_123456", Instant.now().plusSeconds(1950)
            );
            setId(order, 100L);
            return Optional.of(order);
        });

        when(stripeGateway.createDestinationCheckoutSession(any(CreateStripeSessionCommand.class)))
                .thenReturn(new StripeCheckoutSessionResult("cs_test_abc", "pi_test_xyz", "https://checkout.stripe.com/pay/cs_test_abc"));

        CheckoutSessionResponse response = checkoutService.createCheckoutSession(
                new CreateCheckoutSessionRequest(10L, 2),
                "buyer@openfest.com"
        );

        assertFalse(response.isFree());
        assertEquals(OrderStatus.PENDING, response.getStatus());
        assertEquals("https://checkout.stripe.com/pay/cs_test_abc", response.getCheckoutUrl());
        assertEquals("cs_test_abc", response.getStripeCheckoutSessionId());
        assertEquals(5000L, response.getTotalAmountCents());
        assertEquals(175L, response.getApplicationFeeCents());

        ArgumentCaptor<CreateStripeSessionCommand> cmdCaptor = ArgumentCaptor.forClass(CreateStripeSessionCommand.class);
        verify(stripeGateway).createDestinationCheckoutSession(cmdCaptor.capture());
        CreateStripeSessionCommand cmd = cmdCaptor.getValue();
        assertEquals(2500L, cmd.unitPriceCents());
        assertEquals(2, cmd.quantity());
        assertEquals(175L, cmd.applicationFeeCents());
        assertEquals("acct_123456", cmd.destinationAccountId());
        assertEquals("cad", cmd.currency());
        assertTrue(cmd.expiresAtEpochSeconds() >= Instant.now().plusSeconds(1800).getEpochSecond());
        assertEquals("http://localhost:3000/checkout/success?session_id={CHECKOUT_SESSION_ID}", cmd.successUrl());
        assertEquals("http://localhost:3000/checkout/cancel?order_id=100", cmd.cancelUrl());

        verify(ticketOrderRepository).expireStalePendingOrders(eq(10L), any(Instant.class));
    }

    @Test
    void createCheckoutSession_InsufficientCapacity_ThrowsConflictAndDoesNotCallStripe() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", true);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2000L, 10, EventStatus.PUBLISHED);

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(event));
        when(ticketRepository.countByEventIdAndStatusNot(10L, TicketStatus.CANCELLED)).thenReturn(7L);
        when(ticketOrderRepository.sumActiveHeldQuantity(eq(10L), eq(OrderStatus.PENDING), any(Instant.class)))
                .thenReturn(2L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> checkoutService.createCheckoutSession(new CreateCheckoutSessionRequest(10L, 2), "buyer@openfest.com")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(stripeGateway, never()).createDestinationCheckoutSession(any());
        verify(ticketOrderRepository, never()).save(any());
    }

    @Test
    void createCheckoutSession_OrganizerNotOnboarded_BlocksCheckout() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", false);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2000L, 50, EventStatus.PUBLISHED);

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(event));
        when(ticketRepository.countByEventIdAndStatusNot(10L, TicketStatus.CANCELLED)).thenReturn(0L);
        when(ticketOrderRepository.sumActiveHeldQuantity(eq(10L), eq(OrderStatus.PENDING), any(Instant.class)))
                .thenReturn(0L);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> checkoutService.createCheckoutSession(new CreateCheckoutSessionRequest(10L, 1), "buyer@openfest.com")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(stripeGateway, never()).createDestinationCheckoutSession(any());
        verify(ticketOrderRepository, never()).save(any());
    }

    @Test
    void createCheckoutSession_FreeEvent_BypassesStripeAndIssuesTickets() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", null, false);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event freeEvent = createEvent(10L, organizer, 0L, 50, EventStatus.PUBLISHED);

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(freeEvent));
        when(ticketRepository.countByEventIdAndStatusNot(10L, TicketStatus.CANCELLED)).thenReturn(0L);
        when(ticketOrderRepository.sumActiveHeldQuantity(eq(10L), eq(OrderStatus.PENDING), any(Instant.class)))
                .thenReturn(0L);
        when(ticketOrderRepository.save(any(TicketOrder.class))).thenAnswer(inv -> {
            TicketOrder order = inv.getArgument(0);
            setId(order, 201L);
            return order;
        });

        Ticket issued = new Ticket("OF-FREE-1234", freeEvent, buyer);
        setId(issued, 301L);
        when(ticketService.issueTicketsForOrder(any(TicketOrder.class))).thenReturn(List.of(issued));

        CheckoutSessionResponse response = checkoutService.createCheckoutSession(
                new CreateCheckoutSessionRequest(10L, 1),
                "buyer@openfest.com"
        );

        assertTrue(response.isFree());
        assertEquals(OrderStatus.PAID, response.getStatus());
        assertNull(response.getCheckoutUrl());
        assertEquals(1, response.getTickets().size());
        assertEquals("OF-FREE-1234", response.getTickets().get(0).getTicketCode());
        verify(stripeGateway, never()).createDestinationCheckoutSession(any());
    }

    @Test
    void createCheckoutSession_StripeThrows_CompensatesByCancellingPendingOrder() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", true);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2000L, 50, EventStatus.PUBLISHED);

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(event));
        when(ticketRepository.countByEventIdAndStatusNot(10L, TicketStatus.CANCELLED)).thenReturn(0L);
        when(ticketOrderRepository.sumActiveHeldQuantity(eq(10L), eq(OrderStatus.PENDING), any(Instant.class)))
                .thenReturn(0L);

        TicketOrder savedPending = new TicketOrder(
                event, buyer, 1, 2000L, 2000L, 100L, "cad", OrderStatus.PENDING, "acct_123456", Instant.now().plusSeconds(1950)
        );
        setId(savedPending, 500L);
        when(ticketOrderRepository.save(any(TicketOrder.class))).thenAnswer(inv -> {
            TicketOrder order = inv.getArgument(0);
            if (order.getId() == null) {
                setId(order, 500L);
            }
            return order;
        });
        when(ticketOrderRepository.findByIdForUpdate(500L)).thenReturn(Optional.of(savedPending));
        when(stripeGateway.createDestinationCheckoutSession(any()))
                .thenThrow(new ApiConnectionException("Network timeout"));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> checkoutService.createCheckoutSession(new CreateCheckoutSessionRequest(10L, 1), "buyer@openfest.com")
        );

        assertEquals(HttpStatus.BAD_GATEWAY, ex.getStatusCode());
        assertEquals(OrderStatus.CANCELLED, savedPending.getStatus());
        verify(ticketOrderRepository, times(2)).save(any(TicketOrder.class));
    }

    @Test
    void getOrderBySessionId_DifferentBuyer_ThrowsForbidden() {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", true);
        User owner = createUser(2L, "owner@openfest.com", null, false);
        User intruder = createUser(3L, "intruder@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2000L, 50, EventStatus.PUBLISHED);

        TicketOrder order = new TicketOrder(
                event, owner, 1, 2000L, 2000L, 100L, "cad", OrderStatus.PAID, "acct_123456", Instant.now()
        );
        setId(order, 600L);
        order.setStripeCheckoutSessionId("cs_test_owner");

        when(userRepository.findByEmail("intruder@openfest.com")).thenReturn(Optional.of(intruder));
        when(ticketOrderRepository.findByStripeCheckoutSessionId("cs_test_owner")).thenReturn(Optional.of(order));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> checkoutService.getOrderBySessionId("cs_test_owner", "intruder@openfest.com")
        );

        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
    }

    @Test
    void cancelPendingOrder_ExpiresStripeSessionAndReleasesReservation() throws Exception {
        User organizer = createUser(1L, "organizer@openfest.com", "acct_123456", true);
        User buyer = createUser(2L, "buyer@openfest.com", null, false);
        Event event = createEvent(10L, organizer, 2000L, 50, EventStatus.PUBLISHED);

        TicketOrder pendingOrder = new TicketOrder(
                event, buyer, 2, 2000L, 4000L, 150L, "cad", OrderStatus.PENDING, "acct_123456", Instant.now().plusSeconds(1950)
        );
        setId(pendingOrder, 700L);
        pendingOrder.setStripeCheckoutSessionId("cs_pending_700");

        when(userRepository.findByEmail("buyer@openfest.com")).thenReturn(Optional.of(buyer));
        when(ticketOrderRepository.findWithDetailsById(700L)).thenReturn(Optional.of(pendingOrder));
        when(ticketOrderRepository.findByIdForUpdate(700L)).thenReturn(Optional.of(pendingOrder));
        when(ticketOrderRepository.save(pendingOrder)).thenReturn(pendingOrder);
        when(ticketRepository.findByOrderIdOrderByIdAsc(700L)).thenReturn(List.of());

        OrderStatusResponse response = checkoutService.cancelPendingOrder(700L, "buyer@openfest.com");

        assertEquals(OrderStatus.CANCELLED, response.getStatus());
        verify(stripeGateway).expireCheckoutSession("cs_pending_700");
        verify(ticketOrderRepository).save(pendingOrder);
    }
}
