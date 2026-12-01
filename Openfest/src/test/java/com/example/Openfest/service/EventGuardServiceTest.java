package com.example.Openfest.service;

import com.example.Openfest.dto.EventGuardResponse;
import com.example.Openfest.dto.EventResponse;
import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventGuard;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventGuardRepository;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EventGuardServiceTest {

    @Mock
    private EventGuardRepository eventGuardRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    private EventGuardService eventGuardService;

    @BeforeEach
    void setUp() {
        eventGuardService = new EventGuardService(eventGuardRepository, eventRepository, userRepository);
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

    private User createUser(Long id, String email) {
        User user = new User(email, "hashed");
        setId(user, id);
        return user;
    }

    private Event createEvent(Long id, User creator, String title) {
        Event event = new Event(
                creator,
                title,
                "Desc",
                "High Park, Toronto",
                100,
                AgeRestriction.ALL_AGES,
                BigDecimal.ZERO,
                EventStatus.PUBLISHED
        );
        setId(event, id);
        return event;
    }

    @Test
    void addGuard_CreatorAssignsGuard_NormalizesEmailAndSaves() {
        User creator = createUser(1L, "creator@openfest.com");
        User guardUser = createUser(2L, "guard@openfest.com");
        Event event = createEvent(10L, creator, "Twilight Jazz");

        when(userRepository.findByEmail("creator@openfest.com")).thenReturn(Optional.of(creator));
        when(userRepository.findByEmail("guard@openfest.com")).thenReturn(Optional.of(guardUser));
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));
        when(eventGuardRepository.existsByEventIdAndGuardEmailIgnoreCase(10L, "guard@openfest.com")).thenReturn(false);
        when(eventGuardRepository.save(any(EventGuard.class))).thenAnswer(inv -> {
            EventGuard saved = inv.getArgument(0);
            setId(saved, 50L);
            return saved;
        });

        EventGuardResponse response = eventGuardService.addGuard(10L, " Guard@OpenFest.com ", "creator@openfest.com");

        assertEquals(50L, response.getId());
        assertEquals(10L, response.getEventId());
        assertEquals("guard@openfest.com", response.getGuardEmail());
    }

    @Test
    void addGuard_NonCreator_ThrowsForbidden() {
        User creator = createUser(1L, "creator@openfest.com");
        User other = createUser(2L, "other@openfest.com");
        Event event = createEvent(10L, creator, "Twilight Jazz");

        when(userRepository.findByEmail("other@openfest.com")).thenReturn(Optional.of(other));
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> eventGuardService.addGuard(10L, "guard@openfest.com", "other@openfest.com")
        );
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatusCode());
        verify(eventGuardRepository, never()).save(any());
    }

    @Test
    void addGuard_Duplicate_ThrowsConflict() {
        User creator = createUser(1L, "creator@openfest.com");
        User guardUser = createUser(2L, "guard@openfest.com");
        Event event = createEvent(10L, creator, "Twilight Jazz");

        when(userRepository.findByEmail("creator@openfest.com")).thenReturn(Optional.of(creator));
        when(userRepository.findByEmail("guard@openfest.com")).thenReturn(Optional.of(guardUser));
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));
        when(eventGuardRepository.existsByEventIdAndGuardEmailIgnoreCase(10L, "guard@openfest.com")).thenReturn(true);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> eventGuardService.addGuard(10L, "guard@openfest.com", "creator@openfest.com")
        );
        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
    }

    @Test
    void removeGuard_CreatorDeletesAssignedGuard() {
        User creator = createUser(1L, "creator@openfest.com");
        Event event = createEvent(10L, creator, "Twilight Jazz");
        EventGuard guard = new EventGuard(event, "guard@openfest.com");
        setId(guard, 77L);

        when(userRepository.findByEmail("creator@openfest.com")).thenReturn(Optional.of(creator));
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));
        when(eventGuardRepository.findById(77L)).thenReturn(Optional.of(guard));

        eventGuardService.removeGuard(10L, 77L, "creator@openfest.com");

        verify(eventGuardRepository, times(1)).delete(guard);
    }

    @Test
    void getGateAccessibleEvents_CombinesOwnedAndGuardedWithoutDuplicates() {
        User staff = createUser(2L, "staff@openfest.com");
        User otherCreator = createUser(1L, "creator@openfest.com");
        Event ownedEvent = createEvent(10L, staff, "My Own Event");
        Event guardedEvent = createEvent(20L, otherCreator, "Assigned Gate Event");
        EventGuard assignment = new EventGuard(guardedEvent, "staff@openfest.com");

        when(userRepository.findByEmail("staff@openfest.com")).thenReturn(Optional.of(staff));
        when(eventRepository.findByCreatorIdOrderByCreatedAtDesc(2L)).thenReturn(List.of(ownedEvent));
        when(eventGuardRepository.findByGuardEmailIgnoreCaseOrderByAssignedAtDesc("staff@openfest.com"))
                .thenReturn(List.of(assignment));

        List<EventResponse> events = eventGuardService.getGateAccessibleEvents("staff@openfest.com");

        assertEquals(2, events.size());
        assertEquals(10L, events.get(0).getId());
        assertEquals(20L, events.get(1).getId());
    }

    @Test
    void addGuard_UnregisteredEmail_ThrowsBadRequest() {
        User creator = createUser(1L, "creator@openfest.com");
        Event event = createEvent(10L, creator, "Twilight Jazz");

        when(userRepository.findByEmail("creator@openfest.com")).thenReturn(Optional.of(creator));
        when(userRepository.findByEmail("missing@openfest.com")).thenReturn(Optional.empty());
        when(eventRepository.findById(10L)).thenReturn(Optional.of(event));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> eventGuardService.addGuard(10L, "missing@openfest.com", "creator@openfest.com")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(eventGuardRepository, never()).save(any());
    }
}
