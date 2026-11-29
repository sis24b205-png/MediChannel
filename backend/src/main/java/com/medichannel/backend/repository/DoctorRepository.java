package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface DoctorRepository
        extends JpaRepository<Doctor, Long> {

    Optional<Doctor> findByUserId(Long userId);

    boolean existsBySlmcRegistrationNumber(
            String slmcRegistrationNumber);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Doctor> findOneByDoctorId(Long doctorId);

    boolean existsBySlmcRegistrationNumberAndDoctorIdNot(
            String slmcRegistrationNumber,
            Long doctorId);

    Page<Doctor> findByFullNameContainingIgnoreCase(
            String fullName,
            Pageable pageable);


    boolean existsBySpecialisationIdAndActiveTrue(
            Long specialisationId);

    long countBySpecialisationId(
            Long specialisationId);

}
