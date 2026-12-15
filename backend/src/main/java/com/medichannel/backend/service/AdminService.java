package com.medichannel.backend.service;

import com.medichannel.backend.dto.CreateDoctorRequest;
import com.medichannel.backend.dto.CreateManagerRequest;
import com.medichannel.backend.dto.StaffAccountResponse;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Specialisation;

import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SpecialisationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;

import java.net.InetAddress;
import java.nio.charset.StandardCharsets;
import java.util.Locale;

import java.sql.SQLException;

import java.time.OffsetDateTime;

import com.medichannel.backend.dto.AdminUserResponse;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.Set;
import java.util.List;
import com.medichannel.backend.dto.CustomerSpecialisationResponse;

import com.medichannel.backend.dto.UpdateUserStatusRequest;

import com.medichannel.backend.dto.ResetStaffPasswordRequest;



@Service
public class AdminService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final PasswordEncoder passwordEncoder;
    private final EncryptionService encryptionService;
    private final LookupHashService lookupHashService;
    private final AuditLogService auditLogService;
    private final DirectoryCacheService directoryCache;

    public AdminService(
            UserRepository userRepository,
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            PasswordEncoder passwordEncoder,
            EncryptionService encryptionService,
            LookupHashService lookupHashService,
            AuditLogService auditLogService,
            DirectoryCacheService directoryCache) {

        this.userRepository = userRepository;
        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.passwordEncoder = passwordEncoder;
        this.encryptionService = encryptionService;
        this.lookupHashService = lookupHashService;
        this.auditLogService = auditLogService;
        this.directoryCache = directoryCache;
    }
        private User createStaffUser(
            String email,
            String temporaryPassword,
            String role) {

        if (!"DOCTOR".equals(role) &&
                !"MANAGER".equals(role)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid staff role");
        }

        String normalizedEmail =
                email.trim().toLowerCase(Locale.ROOT);

        if (temporaryPassword.getBytes(
                StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password exceeds allowed length");
        }

        String emailHash =
                lookupHashService.hashEmail(normalizedEmail);

        if (userRepository.existsByEmailHash(emailHash)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already exists");
        }

        User user = new User();

        user.setEmailEncrypted(
                encryptionService.encrypt(normalizedEmail));

        user.setEmailHash(emailHash);

        user.setPasswordHash(
                passwordEncoder.encode(temporaryPassword));

        user.setRole(role);
        user.setActive(true);
        user.setFailedLoginAttempts(0);
        user.setLockedUntil(null);
        user.setMustChangePassword(true);

        try {
            return userRepository.saveAndFlush(user);

        } catch (DataIntegrityViolationException exception) {
            throw handleIntegrityViolation(exception);
        }
    }
        @Transactional
    @org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
    public StaffAccountResponse createDoctor(
            Long adminUserId,
            CreateDoctorRequest request,
            InetAddress ipAddress) {
            validateAdmin(adminUserId);

        String slmcNumber =
                request.slmcRegistrationNumber()
                        .trim()
                        .toUpperCase(Locale.ROOT);

        if (slmcNumber.isBlank() ||
                slmcNumber.length() > 50) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid SLMC registration number");
        }

        if (doctorRepository
                .existsBySlmcRegistrationNumber(slmcNumber)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "SLMC registration number already exists");
        }

        Specialisation specialisation =
                specialisationRepository
                        .findOneBySpecialisationId(request.specialisationId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Specialisation not found"));

        if (!specialisation.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Specialisation is inactive");
        }

        User savedUser = createStaffUser(
                request.email(),
                request.temporaryPassword(),
                "DOCTOR");

        Doctor doctor = new Doctor();

        doctor.setUserId(savedUser.getUserId());

        doctor.setSpecialisationId(
                specialisation.getSpecialisationId());

        doctor.setFullName(
                request.fullName().trim());

        doctor.setSlmcRegistrationNumber(slmcNumber);

        doctor.setQualifications(
                request.qualifications().trim());

        doctor.setConsultationFee(
                request.consultationFee());

        doctor.setBio(
                request.bio() == null
                        ? null
                        : request.bio().trim());

        doctor.setActive(true);

        Doctor savedDoctor;

        try {
            savedDoctor =
                    doctorRepository.saveAndFlush(doctor);

        } catch (DataIntegrityViolationException exception) {
            throw handleIntegrityViolation(exception);
        }

        auditLogService.record(
                adminUserId,
                "DOCTOR_ACCOUNT_CREATED",
                "USER",
                savedUser.getUserId(),
                "SUCCESS",
                ipAddress);

        return new StaffAccountResponse(
                savedUser.getUserId(),
                savedDoctor.getDoctorId(),
                savedUser.getRole(),
                savedUser.isActive(),
                savedUser.isMustChangePassword(),
                "Doctor account created successfully");
    }
        @Transactional
    public StaffAccountResponse createManager(
            Long adminUserId,
            CreateManagerRequest request,
            InetAddress ipAddress) {

            validateAdmin(adminUserId);
        User savedUser = createStaffUser(
                request.email(),
                request.temporaryPassword(),
                "MANAGER");

        auditLogService.record(
                adminUserId,
                "MANAGER_ACCOUNT_CREATED",
                "USER",
                savedUser.getUserId(),
                "SUCCESS",
                ipAddress);

        return new StaffAccountResponse(
                savedUser.getUserId(),
                null,
                savedUser.getRole(),
                savedUser.isActive(),
                savedUser.isMustChangePassword(),
                "Manager account created successfully");
    }
        private RuntimeException handleIntegrityViolation(
            DataIntegrityViolationException exception) {

        Throwable cause = exception;

        while (cause != null) {

            if (cause instanceof SQLException sqlException) {

                if ("23505".equals(
                        sqlException.getSQLState())) {

                    return new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Email or SLMC registration number already exists");
                }
            }

            cause = cause.getCause();
        }

        return exception;
    }
        private void validateAdmin(Long adminUserId) {

        User admin = userRepository
                .findOneByUserId(adminUserId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Admin access denied"));

        if (!"ADMIN".equals(admin.getRole())
                || !admin.isActive()
                || admin.isMustChangePassword()
                || (admin.getLockedUntil() != null
                    && admin.getLockedUntil()
                            .isAfter(OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin access denied");
        }
    }

    @Transactional
    public Page<AdminUserResponse> listUsers(
            Long adminUserId,
            String role,
            Boolean active,
            String email,
            int page,
            int size) {

        validateAdmin(adminUserId);

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters");
        }

        Specification<User> specification =
                (root, query, cb) -> cb.conjunction();

        if (role != null && !role.isBlank()) {

            String normalizedRole =
                    role.trim().toUpperCase(Locale.ROOT);

            if (!Set.of("CUSTOMER", "DOCTOR",
                    "MANAGER", "ADMIN")
                    .contains(normalizedRole)) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid user role");
            }

            specification = specification.and(
                    (root, query, cb) ->
                            cb.equal(root.get("role"),
                                    normalizedRole));
        }

        if (active != null) {

            specification = specification.and(
                    (root, query, cb) ->
                            cb.equal(root.get("active"),
                                    active));
        }

        if (email != null && !email.isBlank()) {

            String normalizedEmail =
                    email.trim().toLowerCase(Locale.ROOT);

            if (normalizedEmail.length() > 254) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Invalid email");
            }

            String emailHash =
                    lookupHashService.hashEmail(
                            normalizedEmail);

            specification = specification.and(
                    (root, query, cb) ->
                            cb.equal(root.get("emailHash"),
                                    emailHash));
        }

        PageRequest pageRequest = PageRequest.of(
                page,
                size,
                Sort.by("userId").ascending());

        return userRepository
                .findAll(specification, pageRequest)
                .map(this::toAdminUserResponse);
    }

    @Transactional
    public AdminUserResponse getUserById(
            Long adminUserId,
            Long userId) {

        validateAdmin(adminUserId);

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));

        return toAdminUserResponse(user);
    }

    private AdminUserResponse toAdminUserResponse(
            User user) {

        return new AdminUserResponse(
                user.getUserId(),
                encryptionService.decrypt(
                        user.getEmailEncrypted()),
                user.getRole(),
                user.isActive(),
                user.isMustChangePassword(),
                user.getFailedLoginAttempts(),
                user.getLockedUntil(),
                user.getCreatedAt(),
                user.getUpdatedAt());
    }
    @Transactional
@org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
public AdminUserResponse updateUserStatus(
        Long adminUserId,
        Long targetUserId,
        UpdateUserStatusRequest request,
        InetAddress ipAddress) {

    validateAdmin(adminUserId);

    boolean newStatus = request.active();

    if (adminUserId.equals(targetUserId) && !newStatus) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Admin cannot deactivate own account");
    }

    User targetUser = userRepository
            .findOneByUserId(targetUserId)
            .orElseThrow(() ->
                    new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "User not found"));

    if (targetUser.isActive() == newStatus) {
        return toAdminUserResponse(targetUser);
    }

    targetUser.setActive(newStatus);

    if (!newStatus) {
        targetUser.revokeTokens();
    }

    User savedUser = userRepository.save(targetUser);

    String action = newStatus
            ? "USER_ACTIVATED"
            : "USER_DEACTIVATED";

    auditLogService.record(
            adminUserId,
            action,
            "USER",
            savedUser.getUserId(),
            "SUCCESS",
            ipAddress);

    return toAdminUserResponse(savedUser);
        }
            @Transactional
    public void resetStaffPassword(
            Long adminUserId,
            Long targetUserId,
            ResetStaffPasswordRequest request,
            InetAddress ipAddress) {

        validateAdmin(adminUserId);

        User targetUser = userRepository
                .findOneByUserId(targetUserId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "User not found"));

        if (!"DOCTOR".equals(targetUser.getRole())
                && !"MANAGER".equals(targetUser.getRole())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only doctor and manager passwords can be reset");
        }

        String temporaryPassword =
                request.temporaryPassword();

        if (temporaryPassword
                .getBytes(StandardCharsets.UTF_8).length > 72) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Password exceeds BCrypt byte limit");
        }

        if (passwordEncoder.matches(
                temporaryPassword,
                targetUser.getPasswordHash())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Temporary password must differ from current password");
        }

        targetUser.setPasswordHash(
                passwordEncoder.encode(temporaryPassword));

        targetUser.setMustChangePassword(true);
        targetUser.revokeTokens();

        targetUser.setFailedLoginAttempts(0);

        targetUser.setLockedUntil(null);

        User savedUser =
                userRepository.save(targetUser);

        auditLogService.record(
                adminUserId,
                "STAFF_PASSWORD_RESET",
                "USER",
                savedUser.getUserId(),
                "SUCCESS",
                ipAddress);
    }

    @Transactional
    public List<CustomerSpecialisationResponse>
            getActiveSpecialisations(Long adminUserId) {

        validateAdmin(adminUserId);

        return directoryCache.getSpecialisations();
    }
}
