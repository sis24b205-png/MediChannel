package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
public class DirectoryCacheService {

    private final DoctorRepository doctors;
    private final UserRepository users;
    private final SpecialisationRepository specialisations;

    public DirectoryCacheService(
            DoctorRepository doctors,
            UserRepository users,
            SpecialisationRepository specialisations) {

        this.doctors = doctors;
        this.users = users;
        this.specialisations = specialisations;
    }

    @Cacheable(cacheNames = "specialisationDirectory")
    @Transactional(readOnly = true)
    public List<CustomerSpecialisationResponse> getSpecialisations() {

        return specialisations
            .findByActiveTrueOrderByNameAsc()
            .stream()
            .map(s -> new CustomerSpecialisationResponse(
                s.getSpecialisationId(),
                s.getName(),
                s.getDescription()))
            .toList();
    }

    @Cacheable(cacheNames = "doctorDirectory")
    @Transactional(readOnly = true)
    public List<CustomerDoctorResponse> getDoctors() {

        Map<Long, Specialisation> activeSpecs = new HashMap<>();

        for (Specialisation spec :
                specialisations.findByActiveTrueOrderByNameAsc()) {

            activeSpecs.put(spec.getSpecialisationId(), spec);
        }

        List<Doctor> allDoctors = doctors.findAll();

        Set<Long> activeDoctorUsers = new HashSet<>();

        for (User user : users.findAllById(
                allDoctors.stream()
                    .map(Doctor::getUserId)
                    .toList())) {

            if (user.isActive()
                    && "DOCTOR".equals(user.getRole())) {

                activeDoctorUsers.add(user.getUserId());
            }
        }

        return allDoctors.stream()
            .filter(Doctor::isActive)
            .filter(d -> activeDoctorUsers.contains(d.getUserId()))
            .filter(d -> activeSpecs.containsKey(
                d.getSpecialisationId()))
            .sorted(Comparator.comparing(Doctor::getFullName))
            .map(d -> new CustomerDoctorResponse(
                d.getDoctorId(),
                d.getFullName(),
                d.getSpecialisationId(),
                activeSpecs.get(d.getSpecialisationId()).getName(),
                d.getSlmcRegistrationNumber(),
                d.getQualifications(),
                d.getConsultationFee(),
                d.getBio()
            ))
            .toList();
    }
}