package com.example.Openfest.service;

import com.example.Openfest.dto.CreateEventRequest;
import com.example.Openfest.dto.EventResponse;
import com.example.Openfest.dto.UpdateEventRequest;
import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventGuardRepository;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.RsvpRepository;
import com.example.Openfest.repository.TicketRepository;
import com.example.Openfest.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

@Service
public class EventService {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private TicketRepository ticketRepository;
    private RsvpRepository rsvpRepository;
    private EventGuardRepository eventGuardRepository;
    private ImageStorageService imageStorageService;
    private CreatorPayoutService creatorPayoutService;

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
    public void setRsvpRepository(RsvpRepository rsvpRepository) {
        this.rsvpRepository = rsvpRepository;
    }

    @Autowired(required = false)
    public void setEventGuardRepository(EventGuardRepository eventGuardRepository) {
        this.eventGuardRepository = eventGuardRepository;
    }

    @Autowired(required = false)
    public void setImageStorageService(ImageStorageService imageStorageService) {
        this.imageStorageService = imageStorageService;
    }
    @Autowired
    public void setCreatorPayoutService(CreatorPayoutService creatorPayoutService) {
        this.creatorPayoutService = creatorPayoutService;
    }

    @Transactional
public EventResponse createEvent(CreateEventRequest request, String authenticatedEmail) {
    User creator = resolveCreator(authenticatedEmail);

    if (request.getPrice() != null
            && request.getPrice().signum() > 0
            && !creatorPayoutService.hasPayoutInformation(creator.getId())) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Please provide your Interac payout information before creating a paid event"
        );
    }

        if (request.getStartTime() != null
                && request.getStartTime().isBefore(LocalDateTime.now().minusMinutes(5))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Event start date and time must be in the future"
            );
        }

        if (!ImageStorageService.isValidImageUrl(request.getImageUrl())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid event cover image URL");
        }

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
                request.getPrice(),
                status
        );
        event.setStartTime(request.getStartTime());
        String normalizedImageUrl = normalizeOptionalImageUrl(request.getImageUrl());
        event.setImageUrl(normalizedImageUrl);

        Event savedEvent = eventRepository.save(event);
        return EventResponse.fromEntity(savedEvent);
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getPublishedEvents(
            String q,
            String city,
            Boolean freeOnly,
            BigDecimal maxPrice,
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
                        return event.getPrice() != null
                                && event.getPrice().compareTo(BigDecimal.ZERO) == 0;
                    }
                    return true;
                })
                .filter(event -> {
                    if (maxPrice != null) {
                        return event.getPrice() != null
                                && event.getPrice().compareTo(maxPrice) <= 0;
                    }
                    return true;
                })
                .filter(event -> {
                    if (ageRestriction != null) {
                        return event.getAgeRestriction() == ageRestriction;
                    }
                    return true;
                })
                .map(EventResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<EventResponse> getEventsByCreator(String authenticatedEmail) {
        User creator = resolveCreator(authenticatedEmail);
        List<Event> events = eventRepository.findByCreatorIdOrderByCreatedAtDesc(creator.getId());
        return events.stream()
                .map(EventResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public EventResponse getEventById(Long eventId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));
        return EventResponse.fromEntity(event);
    }

    @Transactional
    public EventResponse updateEvent(Long eventId, UpdateEventRequest request, String authenticatedEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        User creator = resolveCreator(authenticatedEmail);
        if (event.getCreator() != null && !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this event");
        }
        if (request.getPrice() != null
        && request.getPrice().signum() > 0
        && !creatorPayoutService.hasPayoutInformation(creator.getId())) {

    throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "Please provide your Interac payout information before updating a paid event"
    );
}
        event.setTitle(request.getTitle().trim());
        event.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        event.setLocation(request.getLocation().trim());
        event.setCapacity(request.getCapacity());
        event.setAgeRestriction(request.getAgeRestriction());
        event.setPrice(request.getPrice());
        if (request.getStatus() != null) {
            event.setStatus(request.getStatus());
        }
        if (request.getStartTime() != null) {
            event.setStartTime(request.getStartTime());
        }
        if (request.getImageUrl() != null) {
            if (!ImageStorageService.isValidImageUrl(request.getImageUrl())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid event cover image URL");
            }
            String nextImageUrl = normalizeOptionalImageUrl(request.getImageUrl());
            String previousImageUrl = event.getImageUrl();
            if (previousImageUrl != null && !previousImageUrl.equals(nextImageUrl) && imageStorageService != null) {
                imageStorageService.deleteEventImageByUrl(previousImageUrl);
            }
            event.setImageUrl(nextImageUrl);
        }

        Event updated = eventRepository.save(event);
        return EventResponse.fromEntity(updated);
    }

    @Transactional
    public void deleteEvent(Long eventId, String authenticatedEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        User creator = resolveCreator(authenticatedEmail);
        if (event.getCreator() == null || !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this event");
        }

        if (eventGuardRepository != null) {
            eventGuardRepository.deleteByEventId(eventId);
        }
        if (ticketRepository != null) {
            ticketRepository.deleteByEventId(eventId);
        }
        if (rsvpRepository != null) {
            rsvpRepository.deleteByEventId(eventId);
        }

        String oldImageUrl = event.getImageUrl();
        eventRepository.delete(event);

        if (imageStorageService != null && oldImageUrl != null) {
            imageStorageService.deleteEventImageByUrl(oldImageUrl);
        }
    }

    private static String normalizeOptionalImageUrl(String imageUrl) {
        if (imageUrl == null) {
            return null;
        }
        String trimmed = imageUrl.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Transactional
    public EventResponse updateEventStatus(Long eventId, EventStatus newStatus, String authenticatedEmail) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Event not found"));

        User creator = resolveCreator(authenticatedEmail);
        if (event.getCreator() != null && !event.getCreator().getId().equals(creator.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this event");
        }

        if (newStatus == EventStatus.PUBLISHED
        && event.getPrice() != null
        && event.getPrice().signum() > 0
        && !creatorPayoutService.hasPayoutInformation(creator.getId())) {

    throw new ResponseStatusException(
            HttpStatus.BAD_REQUEST,
            "Please provide your Interac payout information before publishing a paid event"
    );
}

event.setStatus(newStatus);
        Event updated = eventRepository.save(event);
        return EventResponse.fromEntity(updated);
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
