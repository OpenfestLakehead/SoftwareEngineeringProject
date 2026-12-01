package com.example.Openfest.service;

import com.example.Openfest.dto.EventGuardResponse;
import com.example.Openfest.dto.EventResponse;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventGuard;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventGuardRepository;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class EventGuardService {

    private final EventGuardRepository eventGuardRepository;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public EventGuardService(
            EventGuardRepository eventGuardRepository,
            EventRepository eventRepository,
            UserRepository userRepository
    ) {
        this.eventGuardRepository = eventGuardRepository;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public EventGuardResponse addGuard(Long eventId, String guardEmail, String authenticatedEmail) {
        User creator = requireAuthenticatedUser(authenticatedEmail);
        Event event = requireOwnedEvent(eventId, creator);

        String normalizedEmail = normalizeEmail(guardEmail);
        if (normalizedEmail.equalsIgnoreCase(creator.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event creator already has full gate check-in access"
            );
        }

        User guardUser = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "No OpenFest account found for that email. Ask the guard to register first."
                ));

        if (eventGuardRepository.existsByEventIdAndGuardEmailIgnoreCase(eventId, guardUser.getEmail())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "This email is already assigned as an Event Guard for this event"
            );
        }

        EventGuard saved = eventGuardRepository.save(new EventGuard(event, guardUser.getEmail()));
        return EventGuardResponse.fromEntity(saved);
    }

    @Transactional
    public void removeGuard(Long eventId, Long guardId, String authenticatedEmail) {
        User creator = requireAuthenticatedUser(authenticatedEmail);
        requireOwnedEvent(eventId, creator);

        EventGuard guard = eventGuardRepository.findById(guardId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event guard not found"));

        if (guard.getEvent() == null || !guard.getEvent().getId().equals(eventId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Event guard not found for this event");
        }

        eventGuardRepository.delete(guard);
    }

    @Transactional(readOnly = true)
    public List<EventGuardResponse> getGuardsForEvent(Long eventId, String authenticatedEmail) {
        User creator = requireAuthenticatedUser(authenticatedEmail);
        requireOwnedEvent(eventId, creator);

        return eventGuardRepository.findByEventIdOrderByAssignedAtAsc(eventId)
                .stream()
                .map(EventGuardResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getGateAccessibleEvents(String authenticatedEmail) {
        User user = requireAuthenticatedUser(authenticatedEmail);

        Map<Long, Event> accessibleById = new LinkedHashMap<>();
        for (Event owned : eventRepository.findByCreatorIdOrderByCreatedAtDesc(user.getId())) {
            accessibleById.put(owned.getId(), owned);
        }
        for (EventGuard assignment : eventGuardRepository.findByGuardEmailIgnoreCaseOrderByAssignedAtDesc(user.getEmail())) {
            Event event = assignment.getEvent();
            if (event != null) {
                accessibleById.putIfAbsent(event.getId(), event);
            }
        }

        return accessibleById.values()
                .stream()
                .map(EventResponse::fromEntity)
                .collect(Collectors.toList());
    }

    public boolean isAuthorizedForGate(Event event, User user) {
        if (event == null || user == null) {
            return false;
        }
        if (event.getCreator() != null && event.getCreator().getId().equals(user.getId())) {
            return true;
        }
        return eventGuardRepository.existsByEventIdAndGuardEmailIgnoreCase(event.getId(), user.getEmail());
    }

    private Event requireOwnedEvent(Long eventId, User creator) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        if (event.getCreator() == null || !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Only the event creator can manage event guards"
            );
        }
        return event;
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Guard email is required");
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private User requireAuthenticatedUser(String email) {
        if (email == null || email.isBlank() || "anonymousUser".equalsIgnoreCase(email)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
