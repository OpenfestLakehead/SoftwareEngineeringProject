package com.example.Openfest.repository;

import com.example.Openfest.entity.TicketOrder;
import com.example.Openfest.entity.OrderStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface TicketOrderRepository extends JpaRepository<TicketOrder, Long> {

    Optional<TicketOrder> findByStripeSessionId(String stripeSessionId);

    boolean existsByEventIdAndAttendeeIdAndStatus(
            Long eventId, Long attendeeId, OrderStatus status);

    long countByEventIdAndStatus(Long eventId, OrderStatus status);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM TicketOrder o WHERE o.id = :orderId")
    Optional<TicketOrder> findByIdForUpdate(
            @Param("orderId") Long orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT o FROM TicketOrder o
            WHERE o.event.id = :eventId
            AND o.attendee.id = :attendeeId
            AND o.status = :status
            """)
    Optional<TicketOrder> findPendingOrderForUpdate(
            @Param("eventId") Long eventId,
            @Param("attendeeId") Long attendeeId,
            @Param("status") OrderStatus status);
}