package com.medichannel.backend.service;

import com.medichannel.backend.dto.SpecialisationRequest;
import com.medichannel.backend.dto.SpecialisationResponse;
import com.medichannel.backend.dto.SpecialisationStatusRequest;

import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.entity.User;

import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;

import java.net.InetAddress;
import java.time.OffsetDateTime;

@Service
public class ManagerSpecialisationService {

    private final SpecialisationRepository specialisationRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public ManagerSpecialisationService(
            SpecialisationRepository specialisationRepository,
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.specialisationRepository = specialisationRepository;
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<SpecialisationResponse> listSpecialisations(
            String search,
            Boolean active,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination parameters");
        }

        String keyword = search == null ? "" : search.trim();

        if (keyword.length() > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Search value too long");
        }

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by("specialisationId").ascending());

        Page<Specialisation> result;

        if (!keyword.isEmpty() && active != null) {

            result = specialisationRepository
                    .findByNameContainingIgnoreCaseAndActive(
                            keyword, active, pageable);

        } else if (!keyword.isEmpty()) {

            result = specialisationRepository
                    .findByNameContainingIgnoreCase(
                            keyword, pageable);

        } else if (active != null) {

            result = specialisationRepository
                    .findByActive(active, pageable);

        } else {

            result = specialisationRepository.findAll(pageable);
        }

        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public SpecialisationResponse getSpecialisation(Long id) {

        validateId(id);

        Specialisation specialisation = specialisationRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Specialisation not found"));

        return toResponse(specialisation);
    }

    @Transactional
    @org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
    public SpecialisationResponse createSpecialisation(
            Long managerUserId,
            SpecialisationRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        String name = request.name().trim();

        if (specialisationRepository.existsByNameIgnoreCase(name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Specialisation name already exists");
        }

        Specialisation specialisation = new Specialisation();

        specialisation.setName(name);
        specialisation.setDescription(
                normaliseDescription(request.description()));
        specialisation.setActive(true);

        saveSpecialisation(specialisation);

        auditLogService.record(
                managerUserId,
                "SPECIALISATION_CREATED",
                "SPECIALISATION",
                specialisation.getSpecialisationId(),
                "SUCCESS",
                ipAddress);

        return toResponse(specialisation);
    }

    @Transactional
    @org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
    public SpecialisationResponse updateSpecialisation(
            Long managerUserId,
            Long id,
            SpecialisationRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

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
                managerUserId,
                "SPECIALISATION_UPDATED",
                "SPECIALISATION",
                id,
                "SUCCESS",
                ipAddress);

        return toResponse(specialisation);
    }

    @Transactional
    @org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
    public SpecialisationResponse updateStatus(
            Long managerUserId,
            Long id,
            SpecialisationStatusRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        Specialisation specialisation = findLocked(id);

        boolean newStatus = request.active();

        if (specialisation.isActive() == newStatus) {
            return toResponse(specialisation);
        }

        if (!newStatus && doctorRepository
                .existsBySpecialisationIdAndActiveTrue(id)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Specialisation has active doctors");
        }

        specialisation.setActive(newStatus);

        saveSpecialisation(specialisation);

        auditLogService.record(
                managerUserId,
                newStatus
                        ? "SPECIALISATION_ACTIVATED"
                        : "SPECIALISATION_DEACTIVATED",
                "SPECIALISATION",
                id,
                "SUCCESS",
                ipAddress);

        return toResponse(specialisation);
    }

    private Specialisation findLocked(Long id) {

        validateId(id);

        return specialisationRepository
                .findOneBySpecialisationId(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Specialisation not found"));
    }

    private void validateId(Long id) {

        if (id == null || id <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid specialisation ID");
        }
    }

    private void saveSpecialisation(
            Specialisation specialisation) {

        try {

            specialisationRepository.saveAndFlush(specialisation);

        } catch (DataIntegrityViolationException exception) {

            Throwable cause = exception.getMostSpecificCause();

            if (cause instanceof java.sql.SQLException sqlException
                    && "23505".equals(sqlException.getSQLState())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Specialisation name already exists");
            }

            throw exception;
        }
    }

    private void validateManager(Long managerUserId) {

        User manager = userRepository
                .findOneByUserId(managerUserId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Invalid account"));

        if (!manager.isActive()
                || (manager.getLockedUntil() != null
                && manager.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Account unavailable");
        }

        if (!"MANAGER".equals(manager.getRole())
                || manager.isMustChangePassword()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Manager access denied");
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
