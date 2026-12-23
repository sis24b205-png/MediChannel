
package com.medichannel.backend.service;

import com.medichannel.backend.dto.SpecialisationRequest;
import com.medichannel.backend.dto.SpecialisationResponse;
import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.OffsetDateTime;

@Service
public class AdminSpecialisationService {

    private final SpecialisationRepository specialisationRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;
    private final ManagerSpecialisationService managerService;

    public AdminSpecialisationService(
            SpecialisationRepository specialisationRepository,
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            AuditLogService auditLogService,
            ManagerSpecialisationService managerService) {

        this.specialisationRepository = specialisationRepository;
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
        this.managerService = managerService;
    }

    @Transactional
    public Page<SpecialisationResponse> list(
            Long adminId,
            String search,
            Boolean active,
            int page,
            int size) {

        validateAdmin(adminId);

        return managerService.listSpecialisations(
                search, active, page, size);
    }

    @Transactional
    @CacheEvict(
        cacheNames = {
            "doctorDirectory",
            "specialisationDirectory"
        },
        allEntries = true
    )
    public SpecialisationResponse create(
            Long adminId,
            SpecialisationRequest request,
            InetAddress ip) {

        validateAdmin(adminId);

        String name = request.name().trim();

        if (specialisationRepository
                .existsByNameIgnoreCase(name)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Specialisation name already exists");
        }

        Specialisation specialisation =
                new Specialisation();

        specialisation.setName(name);
        specialisation.setDescription(
                normaliseDescription(request.description()));
        specialisation.setActive(true);

        saveSpecialisation(specialisation);

        auditLogService.record(
                adminId,
                "SPECIALISATION_CREATED",
                "SPECIALISATION",
                specialisation.getSpecialisationId(),
                "SUCCESS",
                ip);

        return toResponse(specialisation);
    }

    @Transactional
    @CacheEvict(
        cacheNames = {
            "doctorDirectory",
            "specialisationDirectory"
        },
        allEntries = true
    )
    public SpecialisationResponse update(
            Long adminId,
            Long id,
            SpecialisationRequest request,
            InetAddress ip) {

        validateAdmin(adminId);

        Specialisation specialisation = findLocked(id);

        String name = request.name().trim();

        if (specialisationRepository
                .existsByNameIgnoreCaseAndSpecialisationIdNot(
                        name, id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Specialisation name already exists");
        }

        specialisation.setName(name);
        specialisation.setDescription(
                normaliseDescription(request.description()));

        saveSpecialisation(specialisation);

        auditLogService.record(
                adminId,
                "SPECIALISATION_UPDATED",
                "SPECIALISATION",
                id,
                "SUCCESS",
                ip);

        return toResponse(specialisation);
    }

    @Transactional
    @CacheEvict(
        cacheNames = {
            "doctorDirectory",
            "specialisationDirectory"
        },
        allEntries = true
    )
    public void delete(
            Long adminId,
            Long id,
            InetAddress ip) {

        validateAdmin(adminId);

        Specialisation specialisation = findLocked(id);

        if (doctorRepository.countBySpecialisationId(id) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete specialisation linked to doctors");
        }

        try {

            specialisationRepository.delete(specialisation);
            specialisationRepository.flush();

        } catch (DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Cannot delete specialisation linked to existing records");
        }

        auditLogService.record(
                adminId,
                "SPECIALISATION_DELETED",
                "SPECIALISATION",
                id,
                "SUCCESS",
                ip);
    }

    private Specialisation findLocked(Long id) {

        if (id == null || id <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid specialisation ID");
        }

        return specialisationRepository
                .findOneBySpecialisationId(id)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Specialisation not found"));
    }

    private void saveSpecialisation(
            Specialisation specialisation) {

        try {

            specialisationRepository.saveAndFlush(
                    specialisation);

        } catch (DataIntegrityViolationException exception) {

            Throwable cause =
                    exception.getMostSpecificCause();

            if (cause instanceof java.sql.SQLException sql
                    && "23505".equals(sql.getSQLState())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Specialisation name already exists");
            }

            throw exception;
        }
    }

    private void validateAdmin(Long adminId) {

        User admin = userRepository
                .findOneByUserId(adminId)
                .orElseThrow(() ->
                    new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid account"));

        if (!admin.isActive()
                || (admin.getLockedUntil() != null
                && admin.getLockedUntil()
                    .isAfter(OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account unavailable");
        }

        if (!"ADMIN".equals(admin.getRole())
                || admin.isMustChangePassword()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Admin access denied");
        }
    }

    private String normaliseDescription(String description) {

        return description == null || description.isBlank()
                ? null
                : description.trim();
    }

    private SpecialisationResponse toResponse(
            Specialisation specialisation) {

        return new SpecialisationResponse(
                specialisation.getSpecialisationId(),
                specialisation.getName(),
                specialisation.getDescription(),
                specialisation.isActive());
    }
}
