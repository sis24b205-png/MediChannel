package com.medichannel.backend.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record DashboardResponse(

    LocalDate reportDate,

    String timezone,

    String currency,

    Map<String, Object> summary,

    List<Map<String, Object>> appointmentTrends,

    List<Map<String, Object>> appointmentsByType,

    Map<String, Object> noShowStatistics,

    List<Map<String, Object>> revenueByDate,

    List<Map<String, Object>> topDoctors,

    List<Map<String, Object>> doctorRatings,

    List<Map<String, Object>> todaySessions

) {}