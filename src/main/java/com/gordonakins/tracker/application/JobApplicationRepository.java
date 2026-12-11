package com.gordonakins.tracker.application;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface JobApplicationRepository
        extends JpaRepository<JobApplication, Long> {

    List<JobApplication> findByUser_IdOrderByAppliedDateDesc(Long userId);

    List<JobApplication> findByUser_IdAndStatusOrderByAppliedDateDesc(
            Long userId,
            ApplicationStatus status
    );

    Optional<JobApplication> findByIdAndUser_Id(
            Long id,
            Long userId
    );
}
