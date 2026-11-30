package com.medichannel.backend.dto;

import java.time.OffsetDateTime;

public record CustomerNoticeResponse(
    Long noticeId,
    String title,
    String content,
    OffsetDateTime publishedAt,
    OffsetDateTime expiresAt
) {}