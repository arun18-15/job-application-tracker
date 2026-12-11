# Job Application Tracker

A full-stack job application management system built by **Dimmagudi Arun Kumar** using Java, Spring Boot, PostgreSQL, HTML, CSS, and JavaScript.

## Features
- User registration and login
- BCrypt password hashing
- Session-based authentication
- Add, view, update, and delete job applications
- Status tracking: Saved, Applied, Interview, Offer, Rejected
- Priority levels: High, Medium, Low
- Interview-date tracking and notes
- Status filtering
- Server-side validation and API error handling
- User-specific application data
- Responsive browser interface
- PostgreSQL persistence
- Automated JUnit 5 and Mockito tests

## Technology
Java 25, Spring Boot 4.1.1, Spring Web, Spring Data JPA, Jakarta Validation, PostgreSQL, Vanilla JavaScript, Maven, JUnit 5, Mockito.

## Run locally
Configure PostgreSQL using `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD`, then run `mvn spring-boot:run` and open `http://localhost:8080`.

Run tests with `mvn test`.

## API
Authentication: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.

Applications: `/api/applications` with GET, POST, PUT, and DELETE operations plus status filtering.

## Author
**Dimmagudi Arun Kumar** — GitHub: **arun18-15**

## License
MIT License — Copyright (c) 2026 Dimmagudi Arun Kumar

**Project:** Job Application Tracker
