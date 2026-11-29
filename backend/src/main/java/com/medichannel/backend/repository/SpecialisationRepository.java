package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Specialisation;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import java.util.List;

public interface SpecialisationRepository
        extends JpaRepository<Specialisation, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Specialisation> findOneBySpecialisationId(
            Long specialisationId);

    boolean existsByNameIgnoreCase(String name);

    boolean existsByNameIgnoreCaseAndSpecialisationIdNot(
            String name,
            Long specialisationId);

    Page<Specialisation> findByNameContainingIgnoreCase(
            String name,
            Pageable pageable);

    Page<Specialisation> findByActive(
            boolean active,
            Pageable pageable);

    Page<Specialisation> findByNameContainingIgnoreCaseAndActive(
            String name,
            boolean active,
            Pageable pageable);

    List<Specialisation> findByActiveTrueOrderByNameAsc();
}
