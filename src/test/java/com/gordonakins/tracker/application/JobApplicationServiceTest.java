package com.gordonakins.tracker.application;

import com.gordonakins.tracker.auth.User;
import com.gordonakins.tracker.auth.UserRepository;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JobApplicationServiceTest {

    private final JobApplicationRepository repository =
            mock(JobApplicationRepository.class);

    private final UserRepository userRepository =
            mock(UserRepository.class);

    private final JobApplicationService service =
            new JobApplicationService(
                    repository,
                    userRepository
            );

    @Test
    void updateCopiesFieldsAndKeepsId() {

        User user = new User("arun", "password");

        JobApplication old =
                item("Old Co", "Developer", ApplicationStatus.SAVED);

        old.setId(7L);
        old.setUser(user);

        JobApplication changes =
                item(
                        "New Co",
                        "Java Developer",
                        ApplicationStatus.INTERVIEW
                );

        changes.setInterviewDate(
                LocalDate.of(2026, 9, 10)
        );

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(repository.findByIdAndUser(7L, user))
                .thenReturn(Optional.of(old));

        when(repository.save(old))
                .thenReturn(old);

        JobApplication result =
                service.update(7L, changes, 1L);

        assertEquals(7L, result.getId());
        assertEquals("New Co", result.getCompany());
        assertEquals("Java Developer", result.getRole());

        assertEquals(
                ApplicationStatus.INTERVIEW,
                result.getStatus()
        );

        assertEquals(
                LocalDate.of(2026, 9, 10),
                result.getInterviewDate()
        );

        verify(repository).save(old);
    }

    @Test
    void missingIdThrows() {

        User user = new User("arun", "password");

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        when(repository.findByIdAndUser(99L, user))
                .thenReturn(Optional.empty());

        assertThrows(
                ResourceNotFoundException.class,
                () -> service.findById(99L, 1L)
        );
    }

    private JobApplication item(
            String company,
            String role,
            ApplicationStatus status) {

        JobApplication application =
                new JobApplication();

        application.setCompany(company);
        application.setRole(role);
        application.setStatus(status);
        application.setPriority(
                ApplicationPriority.MEDIUM
        );
        application.setAppliedDate(
                LocalDate.of(2026, 8, 20)
        );
        application.setNotes("Test notes");

        return application;
    }
}