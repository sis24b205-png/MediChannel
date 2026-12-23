package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorProfileResponse;
import com.medichannel.backend.dto.UpdateDoctorRequest;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.SpecialisationRepository;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.OffsetDateTime;
import java.util.Locale;

@Service
public class ManagerDoctorService {

    private final DoctorRepository doctorRepository;
    private final SpecialisationRepository specialisationRepository;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    public ManagerDoctorService(
            DoctorRepository doctorRepository,
            SpecialisationRepository specialisationRepository,
            UserRepository userRepository,
            AuditLogService auditLogService) {

        this.doctorRepository = doctorRepository;
        this.specialisationRepository = specialisationRepository;
        this.userRepository = userRepository;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public Page<DoctorProfileResponse> listDoctors(
            String search,
            int page,
            int size) {

        if (page < 0 || size < 1 || size > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid pagination");
        }

        if (search != null && search.length() > 150) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid search");
        }

        var pageable = PageRequest.of(
                page,
                size,
                Sort.by("doctorId").ascending());

        Page<Doctor> doctors;

        if (search == null || search.isBlank()) {
            doctors = doctorRepository.findAll(pageable);
        } else {
            doctors = doctorRepository
                    .findByFullNameContainingIgnoreCase(
                            search.trim(), pageable);
        }

        return doctors.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public DoctorProfileResponse getDoctor(Long doctorId) {

        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"));

        return toResponse(doctor);
    }

    @Transactional
    @org.springframework.cache.annotation.CacheEvict(cacheNames = {"doctorDirectory", "specialisationDirectory"}, allEntries = true)
    public DoctorProfileResponse updateDoctor(
            Long managerUserId,
            Long doctorId,
            UpdateDoctorRequest request,
            InetAddress ipAddress) {

        validateManager(managerUserId);

        Doctor doctor = doctorRepository
                .findOneByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Doctor not found"));

        Specialisation specialisation = specialisationRepository
                .findOneBySpecialisationId(request.specialisationId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Specialisation not found"));

        if (!specialisation.isActive()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Specialisation is inactive");
        }

        String slmc = request.slmcRegistrationNumber()
                .trim()
                .toUpperCase(Locale.ROOT);

        if (slmc.length() > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid SLMC registration number");
        }

        if (doctorRepository
                .existsBySlmcRegistrationNumberAndDoctorIdNot(
                        slmc, doctorId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "SLMC registration number already exists");
        }

        doctor.setFullName(request.fullName().trim());
        doctor.setSlmcRegistrationNumber(slmc);
        doctor.setSpecialisationId(request.specialisationId());
        doctor.setQualifications(request.qualifications().trim());
        doctor.setConsultationFee(request.consultationFee());

        doctor.setBio(request.bio() == null
                ? null
                : request.bio().trim());

        try {

            doctorRepository.saveAndFlush(doctor);

        } catch (DataIntegrityViolationException exception) {

            Throwable cause = exception.getMostSpecificCause();

            if (cause instanceof java.sql.SQLException sqlException
                    && "23505".equals(sqlException.getSQLState())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Duplicate doctor profile");
            }

            throw exception;
        }

        auditLogService.record(
                managerUserId,
                "DOCTOR_PROFILE_UPDATED",
                "DOCTOR",
                doctorId,
                "SUCCESS",
                ipAddress);

        return toResponse(doctor);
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
                    "Access denied");
        }
    }

    private DoctorProfileResponse toResponse(Doctor doctor) {

        return new DoctorProfileResponse(
                doctor.getDoctorId(),
                doctor.getUserId(),
                doctor.getSpecialisationId(),
                doctor.getFullName(),
                doctor.getSlmcRegistrationNumber(),
                doctor.getQualifications(),
                doctor.getConsultationFee(),
                doctor.getBio(),
                doctor.isActive());
    }
}
