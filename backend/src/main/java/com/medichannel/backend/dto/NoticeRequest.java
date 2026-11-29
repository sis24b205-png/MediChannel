package com.medichannel.backend.dto;

import jakarta.validation.constraints.*;

public record NoticeRequest(

    @NotBlank
    @Size(max = 200)
    String title,

    @NotBlank
    @Size(max = 10000)
    String content

) {}