package com.medichannel.backend.dto;

import jakarta.validation.constraints.Future;
import java.time.OffsetDateTime;

public record NoticePublishRequest(

    @Future
    OffsetDateTime expiresAt

) {}