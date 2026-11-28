
package com.medichannel.backend.config;

import com.medichannel.backend.service.AdminBootstrapService;

import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.core.env.Environment;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Component
@ConditionalOnProperty(
        name = "medichannel.bootstrap.admin.enabled",
        havingValue = "true",
        matchIfMissing = false)
public class AdminBootstrapRunner
        implements CommandLineRunner {

    private static final Logger logger =
            LoggerFactory.getLogger(
                    AdminBootstrapRunner.class);

    private final AdminBootstrapService
            adminBootstrapService;

    private final Environment environment;

    public AdminBootstrapRunner(
            AdminBootstrapService adminBootstrapService,
            Environment environment) {

        this.adminBootstrapService =
                adminBootstrapService;

        this.environment = environment;
    }

    @Override
    public void run(String... args) {

        String email = environment.getProperty(
                "MEDICHANNEL_ADMIN_EMAIL");

        String password = environment.getProperty(
                "MEDICHANNEL_ADMIN_PASSWORD");

        boolean created =
                adminBootstrapService.createInitialAdmin(
                        email,
                        password);

        if (created) {

            logger.info(
                    "Initial ADMIN account created successfully");

        } else {

            logger.info(
                    "ADMIN account already exists. Bootstrap skipped");
        }
    }
}
