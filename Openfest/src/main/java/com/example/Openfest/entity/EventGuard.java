package com.example.Openfest.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "event_guards",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_event_guards_event_email",
            columnNames = {"event_id", "guard_email"}
        )
    },
    indexes = {
        @Index(name = "idx_event_guards_event_id", columnList = "event_id"),
        @Index(name = "idx_event_guards_guard_email", columnList = "guard_email")
    }
)
public class EventGuard {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Column(name = "guard_email", nullable = false, length = 255)
    private String guardEmail;

    @Column(nullable = false)
    private LocalDateTime assignedAt;

    protected EventGuard() {
        // Required by JPA
    }

    public EventGuard(Event event, String guardEmail) {
        this.event = event;
        this.guardEmail = guardEmail;
        this.assignedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Event getEvent() {
        return event;
    }

    public String getGuardEmail() {
        return guardEmail;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }
}
