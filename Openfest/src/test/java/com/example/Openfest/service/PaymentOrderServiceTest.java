
package com.example.Openfest.service;

import com.example.Openfest.entity.*;
import com.example.Openfest.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentOrderServiceTest {

    @Mock
    private TicketOrderRepository orderRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private TicketService ticketService;

    @Mock
    private PaymentEmailService paymentEmailService;

    private PaymentOrderService paymentOrderService;

    private User creator;
    private User attendee;
    private Event event;

    private void setId(Object target, Long id) {
        ReflectionTestUtils.setField(target, "id", id);
    }

    @BeforeEach
    void setUp() {
        paymentOrderService = new PaymentOrderService(
                orderRepository,
                eventRepository,
                userRepository,
                ticketRepository,
                ticketService,
                paymentEmailService
        );

        ReflectionTestUtils.setField(
                paymentOrderService, "currency", "cad");

        creator = new User("creator@test.com", "password");
        attendee = new User("attendee@test.com", "password");

        setId(creator, 1L);
        setId(attendee, 2L);

        event = new Event(
                creator,
                "Summer Music Festival",
                "Outdoor music festival",
                "Barrie, Ontario",
                100,
                AgeRestriction.ALL_AGES,
                new BigDecimal("100.00"),
                EventStatus.PUBLISHED
        );

        setId(event, 10L);
    }

    @Test
    void createOrder_Success_CalculatesPlatformFee() {

        when(userRepository.findByEmail("attendee@test.com"))
                .thenReturn(Optional.of(attendee));

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        when(orderRepository.findPendingOrderForUpdate(
                10L, 2L, OrderStatus.PENDING))
                .thenReturn(Optional.empty());

        when(ticketRepository.findByEventIdAndAttendeeId(10L, 2L))
                .thenReturn(Optional.empty());

        when(ticketRepository.countByEventIdAndStatusNot(
                10L, TicketStatus.CANCELLED))
                .thenReturn(0L);

        when(orderRepository.countByEventIdAndStatus(
                10L, OrderStatus.PENDING))
                .thenReturn(0L);

        when(orderRepository.save(any(TicketOrder.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        TicketOrder order = paymentOrderService.createOrder(
                10L, "attendee@test.com");

        assertNotNull(order);
        assertEquals(OrderStatus.PENDING, order.getStatus());
        assertEquals(new BigDecimal("100.00"), order.getAmount());
        assertEquals(new BigDecimal("3.00"), order.getPlatformFee());

        verify(orderRepository).save(any(TicketOrder.class));
    }

    @Test
    void createOrder_ExistingPendingOrder_ReusesOrder() {

        TicketOrder existingOrder = new TicketOrder(
                event, attendee,
                new BigDecimal("100.00"),
                new BigDecimal("3.00")
        );

        when(userRepository.findByEmail("attendee@test.com"))
                .thenReturn(Optional.of(attendee));

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        when(orderRepository.findPendingOrderForUpdate(
                10L, 2L, OrderStatus.PENDING))
                .thenReturn(Optional.of(existingOrder));

        TicketOrder result = paymentOrderService.createOrder(
                10L, "attendee@test.com");

        assertSame(existingOrder, result);

        verify(orderRepository, never()).save(any(TicketOrder.class));
    }

    @Test
    void confirmPayment_Success_ConfirmsOrderAndGeneratesTicket() {

        TicketOrder order = new TicketOrder(
                event, attendee,
                new BigDecimal("100.00"),
                new BigDecimal("3.00")
        );

        order.setStripeSessionId("session_123");

        Ticket ticket = mock(Ticket.class);

        when(ticket.getTicketCode()).thenReturn("OF-TEST-1234");

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        when(eventRepository.findByIdForUpdate(10L))
                .thenReturn(Optional.of(event));

        when(ticketService.issuePaidTicket(event, attendee))
                .thenReturn(ticket);

        TransactionSynchronizationManager.initSynchronization();

        try {
            paymentOrderService.confirmPayment(
                    1L,
                    "session_123",
                    10000L,
                    "cad",
                    "paid"
            );

            assertEquals(OrderStatus.CONFIRMED, order.getStatus());
            assertNotNull(order.getPaidAt());

            verify(ticketService).issuePaidTicket(event, attendee);
            verify(orderRepository).save(order);

            for (TransactionSynchronization synchronization :
                    TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCommit();
            }

            verify(paymentEmailService).sendPaymentConfirmation(
                    "attendee@test.com",
                    "Summer Music Festival",
                    "100.00",
                    "OF-TEST-1234"
            );

        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void confirmPayment_FailedPayment_ThrowsException() {

        TicketOrder order = new TicketOrder(
                event, attendee,
                new BigDecimal("100.00"),
                new BigDecimal("3.00")
        );

        order.setStripeSessionId("session_123");

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        assertThrows(IllegalStateException.class, () ->
                paymentOrderService.confirmPayment(
                        1L, "session_123", 10000L, "cad", "unpaid"
                ));

        assertEquals(OrderStatus.PENDING, order.getStatus());

        verify(ticketService, never()).issuePaidTicket(any(), any());
    }

    @Test
    void confirmPayment_IncorrectAmount_RejectsPayment() {

        TicketOrder order = new TicketOrder(
                event, attendee,
                new BigDecimal("100.00"),
                new BigDecimal("3.00")
        );

        order.setStripeSessionId("session_123");

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        assertThrows(IllegalStateException.class, () ->
                paymentOrderService.confirmPayment(
                        1L, "session_123", 5000L, "cad", "paid"
                ));

        verify(ticketService, never()).issuePaidTicket(any(), any());
    }

    @Test
    void confirmPayment_DuplicateConfirmation_DoesNotGenerateAnotherTicket() {

        TicketOrder order = new TicketOrder(
                event, attendee,
                new BigDecimal("100.00"),
                new BigDecimal("3.00")
        );

        order.setStripeSessionId("session_123");
        order.markConfirmed();

        when(orderRepository.findByIdForUpdate(1L))
                .thenReturn(Optional.of(order));

        paymentOrderService.confirmPayment(
                1L, "session_123", 10000L, "cad", "paid"
        );

        verify(ticketService, never()).issuePaidTicket(any(), any());
        verify(orderRepository, never()).save(any(TicketOrder.class));
    }
}
