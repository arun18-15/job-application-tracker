package com.gordonakins.tracker.application;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(HttpStatus.UNAUTHORIZED)
public class UnauthorizedApplicationException
        extends RuntimeException {

    public UnauthorizedApplicationException(
            String message) {

        super(message);
    }
}