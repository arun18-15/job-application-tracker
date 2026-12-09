package com.gordonakins.tracker.application;

import com.gordonakins.tracker.auth.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByStatus(ApplicationStatus status);

    List<JobApplication> findByUser(User user);

    List<JobApplication> findByUserAndStatus(
            User user,
            ApplicationStatus status
    );

    Optional<JobApplication> findByIdAndUser(
            Long id,
            User user
    );
}