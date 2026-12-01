package com.example.Openfest.service;

import com.example.Openfest.entity.AgeRestriction;
import com.example.Openfest.entity.Event;
import com.example.Openfest.entity.EventStatus;
import com.example.Openfest.entity.User;
import com.example.Openfest.repository.EventRepository;
import com.example.Openfest.repository.RsvpRepository;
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
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RsvpServiceTest {

    @Mock
    private RsvpRepository rsvpRepository;

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    private RsvpService rsvpService;

    @BeforeEach
    void setUp() {
        rsvpService = new RsvpService(rsvpRepository, eventRepository, userRepository);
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

    @Test
    void reserveSpot_CreatorOwnEvent_ThrowsBadRequest() {
        User creator = new User("creator@openfest.com", "hashed");
        setId(creator, 1L);

        Event event = new Event(
                creator,
                "Creator Gathering",
                "Desc",
                "High Park, Toronto",
                100,
                AgeRestriction.ALL_AGES,
                BigDecimal.ZERO,
                EventStatus.PUBLISHED
        );
        setId(event, 10L);

        when(userRepository.findByEmail("creator@openfest.com")).thenReturn(Optional.of(creator));
        when(eventRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(event));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> rsvpService.reserveSpot(10L, "creator@openfest.com")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(rsvpRepository, never()).save(any());
    }
}
