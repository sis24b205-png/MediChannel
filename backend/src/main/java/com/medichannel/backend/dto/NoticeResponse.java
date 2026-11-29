package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record NoticeResponse(

    Long noticeId,
    String title,
    String content,
    String status,
    OffsetDateTime publishedAt,
    OffsetDateTime expiresAt,
    Long createdByUserId,
    Long updatedByUserId,
    OffsetDateTime createdAt,
    OffsetDateTime updatedAt

) {}