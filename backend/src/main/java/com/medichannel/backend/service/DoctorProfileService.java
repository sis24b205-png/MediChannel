package com.medichannel.backend.service;

import com.medichannel.backend.dto.DoctorSelfProfileResponse;
import com.medichannel.backend.entity.Doctor;
import com.medichannel.backend.entity.User;
import com.medichannel.backend.entity.Specialisation;
import com.medichannel.backend.repository.DoctorRepository;
import com.medichannel.backend.repository.UserRepository;
import com.medichannel.backend.repository.SpecialisationRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.time.OffsetDateTime;

@Service
public class DoctorProfileService {

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final SpecialisationRepository specialisationRepository;

    public DoctorProfileService(
            DoctorRepository doctorRepository,
            UserRepository userRepository,
            SpecialisationRepository specialisationRepository) {

        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.specialisationRepository = specialisationRepository;
    }

    @Transactional(readOnly = true)
    public DoctorSelfProfileResponse getOwnProfile(Long userId) {

        Doctor doctor = requireActiveDoctor(userId);

        Specialisation specialisation =
                specialisationRepository
                        .findById(doctor.getSpecialisationId())
                        .orElseThrow(() ->
                                new ResponseStatusException(
                                        HttpStatus.CONFLICT,
                                        "Specialisation not available"));

        return new DoctorSelfProfileResponse(
                doctor.getDoctorId(),
                doctor.getUserId(),
                doctor.getFullName(),
                doctor.getSpecialisationId(),
                specialisation.getName(),
                doctor.getSlmcRegistrationNumber(),
                doctor.getQualifications(),
                doctor.getConsultationFee(),
                doctor.getBio(),
                doctor.isActive()
        );
    }

    @Transactional(readOnly = true)
    public Doctor requireActiveDoctor(Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Access denied"));

        if (!"DOCTOR".equals(user.getRole())
                || !user.isActive()
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                           .isAfter(OffsetDateTime.now()))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Access denied");
        }

        Doctor doctor = doctorRepository
                .findByUserId(userId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.FORBIDDEN,
                                "Doctor profile not available"));

        if (!doctor.isActive()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Doctor profile is inactive");
        }

        return doctor;
    }
}