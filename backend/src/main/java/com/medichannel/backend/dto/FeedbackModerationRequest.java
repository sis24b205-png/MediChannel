package com.medichannel.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record FeedbackModerationRequest(

    @NotBlank
    @Pattern(regexp = "APPROVED|HIDDEN|DELETED")
    String moderationStatus

) {}