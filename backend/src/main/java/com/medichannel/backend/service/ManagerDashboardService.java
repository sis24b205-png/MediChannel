package com.medichannel.backend.service;

import com.medichannel.backend.dto.DashboardResponse;
import com.medichannel.backend.repository.DashboardReportRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

@Service
@Transactional(readOnly = true)
public class ManagerDashboardService {

    private static final String TIMEZONE =
            "Asia/Colombo";

    private static final String CURRENCY =
            "LKR";

    private final DashboardReportRepository
            reportRepository;

    public ManagerDashboardService(
            DashboardReportRepository reportRepository) {

        this.reportRepository = reportRepository;
    }

    @Transactional(
        readOnly = true,
        isolation = Isolation.REPEATABLE_READ
    )
    public DashboardResponse getDashboard() {

        return new DashboardResponse(

                LocalDate.now(
                    ZoneId.of(TIMEZONE)),

                TIMEZONE,

                CURRENCY,

                reportRepository.getSummary(),

                reportRepository
                    .getAppointmentTrends(),

                reportRepository
                    .getAppointmentsByType(),

                reportRepository
                    .getNoShowStatistics(),

                reportRepository
                    .getRevenueByDate(),

                reportRepository
                    .getTopDoctors(),

                reportRepository
                    .getDoctorRatings(),

                reportRepository
                    .getTodaySessions()
        );
    }

    public Map<String, Object> getSummary() {

        return reportRepository.getSummary();
    }

    public List<Map<String, Object>>
            getAppointmentTrends() {

        return reportRepository
                .getAppointmentTrends();
    }

    public List<Map<String, Object>>
            getAppointmentsByType() {

        return reportRepository
                .getAppointmentsByType();
    }

    public Map<String, Object>
            getNoShowStatistics() {

        return reportRepository
                .getNoShowStatistics();
    }

    public List<Map<String, Object>>
            getRevenueByDate() {

        return reportRepository
                .getRevenueByDate();
    }

    public List<Map<String, Object>>
            getTopDoctors() {

        return reportRepository
                .getTopDoctors();
    }

    public List<Map<String, Object>>
            getDoctorRatings() {

        return reportRepository
                .getDoctorRatings();
    }

    public List<Map<String, Object>>
            getTodaySessions() {

        return reportRepository
                .getTodaySessions();
    }
}