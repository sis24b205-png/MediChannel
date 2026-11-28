
package com.medichannel.backend.service;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.JdbcTemplate;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.net.InetAddress;

@Service
public class AdminBootstrapService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EncryptionService encryptionService;
    private final LookupHashService lookupHashService;
    private final AuditLogService auditLogService;
    private final JdbcTemplate jdbcTemplate;

    public AdminBootstrapService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            EncryptionService encryptionService,
            LookupHashService lookupHashService,
            AuditLogService auditLogService,
            JdbcTemplate jdbcTemplate) {

        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.encryptionService = encryptionService;
        this.lookupHashService = lookupHashService;
        this.auditLogService = auditLogService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public boolean createInitialAdmin(
            String email,
            String password) {

        // Prevent concurrent bootstrap operations
        jdbcTemplate.execute(
                "SELECT pg_advisory_xact_lock(2702001)");

        // Do not create another initial ADMIN
        if (userRepository.existsByRole("ADMIN")) {
            return false;
        }

        if (email == null || email.isBlank()) {
            throw new IllegalArgumentException(
                    "ADMIN email is required");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        if (normalizedEmail.length() > 254 ||
                !normalizedEmail.matches(
                        "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {

            throw new IllegalArgumentException(
                    "Invalid ADMIN email");
        }

        if (password == null ||
                password.length() < 12 ||
                password.getBytes(
                        StandardCharsets.UTF_8).length > 72 ||
                !password.matches(
                        "(?s)(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).+")) {

            throw new IllegalArgumentException(
                    "Invalid ADMIN password");
        }

        String emailHash =
                lookupHashService.hashEmail(normalizedEmail);

        if (userRepository.existsByEmailHash(emailHash)) {
            throw new IllegalStateException(
                    "ADMIN email already exists");
        }

        User admin = new User();

        admin.setEmailEncrypted(
                encryptionService.encrypt(normalizedEmail));

        admin.setEmailHash(emailHash);

        admin.setPasswordHash(
                passwordEncoder.encode(password));

        admin.setRole("ADMIN");
        admin.setActive(true);
        admin.setFailedLoginAttempts(0);
        admin.setLockedUntil(null);
        admin.setMustChangePassword(true);

        User savedAdmin = userRepository.save(admin);

        auditLogService.record(
                null,
                "ADMIN_BOOTSTRAP",
                "USER",
                savedAdmin.getUserId(),
                "SUCCESS",
                InetAddress.getLoopbackAddress());

        return true;
    }
}
