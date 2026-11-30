package com.example.Openfest.repository;

import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketOrder;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Optional;

@Repository
public interface TicketOrderRepository extends JpaRepository<TicketOrder, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM TicketOrder o WHERE o.stripeCheckoutSessionId = :sessionId")
    Optional<TicketOrder> findByStripeCheckoutSessionIdForUpdate(@Param("sessionId") String sessionId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM TicketOrder o WHERE o.id = :orderId")
    Optional<TicketOrder> findByIdForUpdate(@Param("orderId") Long orderId);

    @EntityGraph(attributePaths = {"event", "buyer"})
    Optional<TicketOrder> findByStripeCheckoutSessionId(String sessionId);

    @EntityGraph(attributePaths = {"event", "buyer"})
    Optional<TicketOrder> findWithDetailsById(Long id);

    @Query("SELECT COALESCE(SUM(o.quantity), 0) FROM TicketOrder o WHERE o.event.id = :eventId AND o.status = :status AND o.expiresAt > :now")
    long sumActiveHeldQuantity(
            @Param("eventId") Long eventId,
            @Param("status") OrderStatus status,
            @Param("now") Instant now);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE TicketOrder o SET o.status = com.example.Openfest.entity.OrderStatus.EXPIRED WHERE o.event.id = :eventId AND o.status = com.example.Openfest.entity.OrderStatus.PENDING AND o.expiresAt <= :now")
    int expireStalePendingOrders(@Param("eventId") Long eventId, @Param("now") Instant now);
}
