package com.gordonakins.tracker.application;

import com.gordonakins.tracker.auth.User;
import com.gordonakins.tracker.auth.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class JobApplicationService {

    private final JobApplicationRepository repository;
    private final UserRepository userRepository;

    public JobApplicationService(
            JobApplicationRepository repository,
            UserRepository userRepository) {

        this.repository = repository;
        this.userRepository = userRepository;
    }

    public List<JobApplication> findAll(
            ApplicationStatus status,
            Long userId) {

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        if (status == null) {
            return repository.findByUser_IdOrderByAppliedDateDesc(userId);
        }

        return repository.findByUser_IdAndStatusOrderByAppliedDateDesc(
                userId,
                status
        );
    }

    public JobApplication findById(
            Long id,
            Long userId) {

        if (userId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Please login first"
            );
        }

        return repository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Application not found: " + id
                        ));
    }

    public JobApplication create(
            JobApplication application,
            Long userId) {

        validate(application);

        User user = userRepository.getReferenceById(userId);
        application.setUser(user);

        return repository.save(application);
    }

    public JobApplication update(
            Long id,
            JobApplication changes,
            Long userId) {

        JobApplication existing = findById(id, userId);

        existing.setCompany(changes.getCompany());
        existing.setRole(changes.getRole());
        existing.setStatus(changes.getStatus());
        existing.setPriority(changes.getPriority());
        existing.setAppliedDate(changes.getAppliedDate());
        existing.setInterviewDate(changes.getInterviewDate());
        existing.setNotes(changes.getNotes());

        validate(existing);

        return repository.save(existing);
    }

    public void delete(
            Long id,
            Long userId) {

        JobApplication existing = findById(id, userId);
        repository.delete(existing);
    }

    private void validate(JobApplication application) {

        if (application.getCompany() == null ||
                application.getCompany().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Company is required"
            );
        }

        if (application.getRole() == null ||
                application.getRole().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Role is required"
            );
        }

        if (application.getStatus() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Status is required"
            );
        }

        if (application.getPriority() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Priority is required"
            );
        }

        if (application.getAppliedDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Applied date is required"
            );
        }

        if (application.getStatus() == ApplicationStatus.INTERVIEW &&
                application.getInterviewDate() == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Interview date is required"
            );
        }
    }
}
