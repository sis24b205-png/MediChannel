package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Appointment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AppointmentRepository
        extends JpaRepository<Appointment, Long> {

    List<Appointment> findByPatientId(Long patientId);

    List<Appointment>
        findBySessionIdOrderByAppointmentNumber(Long sessionId);

    boolean existsBySessionIdAndPatientIdAndStatusIn(
            Long sessionId,
            Long patientId,
            List<String> statuses);

    boolean existsBySessionId(Long sessionId);

    long countBySessionId(Long sessionId);

    long countBySessionIdAndStatusIn(
            Long sessionId,
            List<String> statuses);


    List<Appointment>
        findBySessionIdInOrderBySessionIdAscAppointmentNumberAsc(
            List<Long> sessionIds);

    @org.springframework.data.jpa.repository.Lock(
        jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query(
        "select a from Appointment a where a.appointmentId = :id")
    java.util.Optional<Appointment> lockAppointmentById(
        @org.springframework.data.repository.query.Param("id")
        Long id);

    @org.springframework.data.jpa.repository.Query(
        "select a from Appointment a where a.appointmentId = :appointmentId " +
        "and exists (select s.sessionId from Session s " +
        "where s.sessionId = a.sessionId and s.doctorId = :doctorId)")
    java.util.Optional<Appointment> findOwnedAppointment(
        @org.springframework.data.repository.query.Param("appointmentId")
        Long appointmentId,
        @org.springframework.data.repository.query.Param("doctorId")
        Long doctorId);


    @org.springframework.data.jpa.repository.Lock(
        jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query(
        "select a from Appointment a " +
        "where a.sessionId = :sessionId " +
        "order by a.appointmentNumber asc")
    List<Appointment> lockSessionAppointments(
        @org.springframework.data.repository.query.Param("sessionId")
        Long sessionId);
}
