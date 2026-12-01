package com.example.Openfest.repository;

import com.example.Openfest.entity.EventGuard;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventGuardRepository extends JpaRepository<EventGuard, Long> {

    boolean existsByEventIdAndGuardEmailIgnoreCase(Long eventId, String guardEmail);

    List<EventGuard> findByEventIdOrderByAssignedAtAsc(Long eventId);

    Optional<EventGuard> findByEventIdAndGuardEmailIgnoreCase(Long eventId, String guardEmail);

    @EntityGraph(attributePaths = {"event", "event.creator"})
    List<EventGuard> findByGuardEmailIgnoreCaseOrderByAssignedAtDesc(String guardEmail);

    void deleteByEventId(Long eventId);
}
