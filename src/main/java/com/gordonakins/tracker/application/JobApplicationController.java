package com.gordonakins.tracker.application;

import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/applications")
public class JobApplicationController {

    private final JobApplicationService service;

    public JobApplicationController(
            JobApplicationService service) {

        this.service = service;
    }

    @GetMapping
    public List<JobApplication> list(
            @RequestParam(required = false)
            ApplicationStatus status,
            HttpSession session) {

        Long userId = getUserId(session);

        return service.findAll(status, userId);
    }

    @GetMapping("/{id}")
    public JobApplication get(
            @PathVariable Long id,
            HttpSession session) {

        Long userId = getUserId(session);

        return service.findById(id, userId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public JobApplication create(
            @Valid @RequestBody JobApplication item,
            HttpSession session) {

        Long userId = getUserId(session);

        return service.create(item, userId);
    }

    @PutMapping("/{id}")
    public JobApplication update(
            @PathVariable Long id,
            @Valid @RequestBody JobApplication item,
            HttpSession session) {

        Long userId = getUserId(session);

        return service.update(id, item, userId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(
            @PathVariable Long id,
            HttpSession session) {

        Long userId = getUserId(session);

        service.delete(id, userId);
    }

    private Long getUserId(HttpSession session) {

        Long userId =
                (Long) session.getAttribute("userId");

        if (userId == null) {
            throw new UnauthorizedApplicationException(
                    "Please login first"
            );
        }

        return userId;
    }
}