package com.example.Openfest.service;

import com.example.Openfest.config.StripeProperties;
import com.example.Openfest.dto.CreateEventRequest;
import com.example.Openfest.dto.EventResponse;
import com.example.Openfest.dto.UpdateEventRequest;
import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.OrderStatus;
import com.example.Openfest.entity.TicketStatus;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.TicketOrderRepository;
import com.example.Openfest.repository.TicketRepository;
import com.example.Openfest.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class EventService {

    private static final long DEFAULT_MIN_PAID_CENTS = 50L;

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private TicketRepository ticketRepository;
    private TicketOrderRepository ticketOrderRepository;
    private StripeProperties stripeProperties;

    public EventService(EventRepository eventRepository,
                        UserRepository userRepository,
                        PasswordEncoder passwordEncoder) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Autowired(required = false)
    public void setTicketRepository(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @Autowired(required = false)
    public void setTicketOrderRepository(TicketOrderRepository ticketOrderRepository) {
        this.ticketOrderRepository = ticketOrderRepository;
    }

    @Autowired(required = false)
    public void setStripeProperties(StripeProperties stripeProperties) {
        this.stripeProperties = stripeProperties;
    }

    @Transactional
    public EventResponse createEvent(CreateEventRequest request, String authenticatedEmail) {
        User creator = resolveCreator(authenticatedEmail);
        validatePriceCents(request.getPriceCents());

        // Ensure status is either DRAFT or PUBLISHED
        EventStatus status = request.getStatus();
        if (status == null || (status != EventStatus.DRAFT && status != EventStatus.PUBLISHED)) {
            status = EventStatus.DRAFT;
        }

        Event event = new Event(
                creator,
                request.getTitle().trim(),
                request.getDescription() != null ? request.getDescription().trim() : null,
                request.getAddressfield1().trim(),
                request.getCity().trim(),
                request.getCapacity(),
                request.getAgeRestriction(),
                request.getPriceCents(),
                status
        );

        Event savedEvent = eventRepository.save(event);
        return toEventResponse(savedEvent);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getPublishedEvents(
            String q,
            String city,
            Boolean freeOnly,
            Long maxPriceCents,
            AgeRestriction ageRestriction) {

        List<Event> publishedEvents = eventRepository.findByStatusOrderByCreatedAtDesc(EventStatus.PUBLISHED);

        String normalizedQuery = (q != null && !q.trim().isEmpty())
                ? q.trim().toLowerCase(Locale.ROOT)
                : null;
        String normalizedCity = (city != null && !city.trim().isEmpty())
                ? city.trim().toLowerCase(Locale.ROOT)
                : null;

        return publishedEvents.stream()
                .filter(event -> event.getStatus() == EventStatus.PUBLISHED)
                .filter(event -> {
                    if (normalizedQuery == null) {
                        return true;
                    }
                    boolean matchesTitle = event.getTitle() != null
                            && event.getTitle().toLowerCase(Locale.ROOT).contains(normalizedQuery);
                    boolean matchesDescription = event.getDescription() != null
                            && event.getDescription().toLowerCase(Locale.ROOT).contains(normalizedQuery);
                    return matchesTitle || matchesDescription;
                })
                .filter(event -> {
                    if (normalizedCity == null) {
                        return true;
                    }
                    boolean matchesCity = event.getCity() != null
                            && event.getCity().toLowerCase(Locale.ROOT).contains(normalizedCity);
                    boolean matchesLocation = event.getLocation() != null
                            && event.getLocation().toLowerCase(Locale.ROOT).contains(normalizedCity);
                    return matchesCity || matchesLocation;
                })
                .filter(event -> {
                    if (Boolean.TRUE.equals(freeOnly)) {
                        return event.isFree();
                    }
                    return true;
                })
                .filter(event -> {
                    if (maxPriceCents != null) {
                        return event.getPriceCents() != null
                                && event.getPriceCents() <= maxPriceCents;
                    }
                    return true;
                })
                .filter(event -> {
                    if (ageRestriction != null) {
                        return event.getAgeRestriction() == ageRestriction;
                    }
                    return true;
                })
                .map(this::toEventResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getEventsByCreator(String authenticatedEmail) {
        User creator = resolveCreator(authenticatedEmail);
        List<Event> events = eventRepository.findByCreatorIdOrderByCreatedAtDesc(creator.getId());
        return events.stream()
                .map(this::toEventResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public EventResponse getEventById(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        return toEventResponse(event);
    }

    @Transactional
    public EventResponse updateEvent(Long eventId, UpdateEventRequest request, String authenticatedEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        User creator = resolveCreator(authenticatedEmail);
        if (event.getCreator() != null && !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this event");
        }

        validatePriceCents(request.getPriceCents());

        event.setTitle(request.getTitle().trim());
        event.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        event.setLocation(request.getLocation().trim());
        event.setCapacity(request.getCapacity());
        event.setAgeRestriction(request.getAgeRestriction());
        event.setPriceCents(request.getPriceCents());
        if (request.getStatus() != null) {
            event.setStatus(request.getStatus());
        }

        Event updated = eventRepository.save(event);
        return toEventResponse(updated);
    }

    @Transactional
    public EventResponse updateEventStatus(Long eventId, EventStatus newStatus, String authenticatedEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        User creator = resolveCreator(authenticatedEmail);
        if (event.getCreator() != null && !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this event");
        }

        event.setStatus(newStatus);
        Event updated = eventRepository.save(event);
        return toEventResponse(updated);
    }

    private void validatePriceCents(Long priceCents) {
        if (priceCents == null || priceCents < 0L) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Price cannot be negative");
        }
        long minCharge = stripeProperties != null
                ? stripeProperties.getMinimumChargeCents()
                : DEFAULT_MIN_PAID_CENTS;
        if (priceCents > 0L && priceCents < minCharge) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Paid ticket price must be at least " + minCharge + " cents (or 0 for free events)"
            );
        }
    }

    private EventResponse toEventResponse(Event event) {
        return EventResponse.fromEntity(event, computeAvailableSpots(event));
    }

    private Integer computeAvailableSpots(Event event) {
        if (event.getCapacity() == null) {
            return null;
        }
        if (event.getId() == null || ticketRepository == null) {
            return event.getCapacity();
        }
        long activeTickets = ticketRepository.countByEventIdAndStatusNot(event.getId(), TicketStatus.CANCELLED);
        long activeHolds = ticketOrderRepository != null
                ? ticketOrderRepository.sumActiveHeldQuantity(event.getId(), OrderStatus.PENDING, Instant.now())
                : 0L;
        long remaining = Math.max(0L, event.getCapacity().longValue() - activeTickets - activeHolds);
        return (int) Math.min(remaining, Integer.MAX_VALUE);
    }

    /**
     * Resolves the creator user.
     * When authentication is in place, retrieves the user by email.
     * For local development/testing before US-09 auth sessions are active,
     * falls back to a default mock user.
     */
    private User resolveCreator(String email) {
        if (email != null && !email.isBlank() && !"anonymousUser".equalsIgnoreCase(email)) {
            return userRepository.findByEmail(email).orElseGet(() -> createMockUser(email));
        }
        // Local testing fallback mock user
        return userRepository.findByEmail("mock-creator@openfest.com")
                .orElseGet(() -> createMockUser("mock-creator@openfest.com"));
    }

    private User createMockUser(String email) {
        User mockUser = new User(email, passwordEncoder.encode("MockPassword123!"));
        return userRepository.save(mockUser);
    }
}
