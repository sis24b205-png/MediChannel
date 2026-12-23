package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Feedback;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Optional;

public interface FeedbackRepository
        extends JpaRepository<Feedback, Long> {

    Optional<Feedback> findByAppointmentId(
            Long appointmentId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Feedback> findOneByFeedbackId(
            Long feedbackId);

    Page<Feedback> findByModerationStatus(
            String moderationStatus,
            Pageable pageable);

    Page<Feedback> findByRating(
            Short rating,
            Pageable pageable);

    Page<Feedback> findByModerationStatusAndRating(
            String moderationStatus,
            Short rating,
            Pageable pageable);

}