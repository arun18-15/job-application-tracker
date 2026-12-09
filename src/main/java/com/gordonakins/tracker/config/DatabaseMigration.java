package com.gordonakins.tracker.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
public class DatabaseMigration implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    public DatabaseMigration(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {

        jdbcTemplate.execute("""
                ALTER TABLE job_applications
                ADD COLUMN IF NOT EXISTS user_id BIGINT
                """);

        jdbcTemplate.execute("""
                DO $$
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1
                        FROM information_schema.table_constraints
                        WHERE constraint_name = 'fk_job_applications_user'
                    ) THEN

                        ALTER TABLE job_applications
                        ADD CONSTRAINT fk_job_applications_user
                        FOREIGN KEY (user_id)
                        REFERENCES users(id);

                    END IF;
                END
                $$;
                """);

        System.out.println(
                "Database migration completed: user_id is ready."
        );
    }
}