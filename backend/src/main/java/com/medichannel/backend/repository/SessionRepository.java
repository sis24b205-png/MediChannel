package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import java.util.Optional;
import java.util.List;
import java.util.Collection;

public interface SessionRepository
        extends JpaRepository<Session, Long>,
                JpaSpecificationExecutor<Session> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Session s where s.sessionId = :id")
    Optional<Session> lockById(@Param("id") Long id);

    List<Session> findByDoctorId(Long doctorId);

    boolean existsByRoomIdAndStatusIn(
            Long roomId,
            Collection<String> statuses);

    Optional<Session> findBySessionIdAndDoctorId(
            Long sessionId,
            Long doctorId);
}