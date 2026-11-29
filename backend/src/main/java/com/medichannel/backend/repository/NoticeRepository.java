package com.medichannel.backend.repository;

import com.medichannel.backend.entity.Notice;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.OffsetDateTime;
import java.util.Optional;

public interface NoticeRepository
        extends JpaRepository<Notice, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Notice> findOneByNoticeId(Long noticeId);

    Page<Notice> findByStatus(
            String status,
            Pageable pageable);

    Page<Notice> findByTitleContainingIgnoreCase(
            String title,
            Pageable pageable);

    Page<Notice> findByTitleContainingIgnoreCaseAndStatus(
            String title,
            String status,
            Pageable pageable);

    @Query("""
        SELECT n FROM Notice n
        WHERE n.status = 'PUBLISHED'
        AND n.publishedAt <= :now
        AND (n.expiresAt IS NULL OR n.expiresAt > :now)
        ORDER BY n.publishedAt DESC, n.noticeId DESC
        """)
    Page<Notice> findVisibleNotices(
            @Param("now") OffsetDateTime now,
            Pageable pageable);
}