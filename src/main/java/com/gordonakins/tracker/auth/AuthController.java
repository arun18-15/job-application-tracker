package com.gordonakins.tracker.auth;

import jakarta.servlet.http.HttpSession;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(
            @RequestBody AuthRequest request,
            HttpSession session) {

        if (request == null ||
                request.username() == null ||
                request.password() == null) {

            throw new IllegalArgumentException(
                    "Username and password are required"
            );
        }

        User user = authService.register(
                request.username(),
                request.password()
        );

        session.setAttribute("userId", user.getId());
        session.setAttribute("username", user.getUsername());

        return new AuthResponse(
                user.getId(),
                user.getUsername()
        );
    }

    @PostMapping("/login")
    public AuthResponse login(
            @RequestBody AuthRequest request,
            HttpSession session) {

        if (request == null ||
                request.username() == null ||
                request.password() == null) {

            throw new IllegalArgumentException(
                    "Username and password are required"
            );
        }

        User user = authService.login(
                request.username(),
                request.password()
        );

        session.setAttribute("userId", user.getId());
        session.setAttribute("username", user.getUsername());

        return new AuthResponse(
                user.getId(),
                user.getUsername()
        );
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpSession session) {
        session.invalidate();
    }

    @GetMapping("/me")
    public AuthResponse me(HttpSession session) {

        Long userId =
                (Long) session.getAttribute("userId");

        String username =
                (String) session.getAttribute("username");

        if (userId == null || username == null) {
            throw new UnauthorizedException(
                    "Not logged in"
            );
        }

        return new AuthResponse(
                userId,
                username
        );
    }

    @ExceptionHandler(IllegalArgumentException.class)
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    public ErrorResponse handleIllegalArgument(
            IllegalArgumentException exception) {

        return new ErrorResponse(
                exception.getMessage()
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    public ErrorResponse handleDatabaseConflict(
            DataIntegrityViolationException exception) {

        return new ErrorResponse(
                "This username is already registered."
        );
    }

    public record AuthRequest(
            String username,
            String password
    ) {
    }

    public record AuthResponse(
            Long id,
            String username
    ) {
    }

    public record ErrorResponse(
            String message
    ) {
    }
}