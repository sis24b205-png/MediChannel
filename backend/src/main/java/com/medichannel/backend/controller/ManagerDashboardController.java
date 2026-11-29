package com.medichannel.backend.controller;

import com.medichannel.backend.dto.DashboardResponse;
import com.medichannel.backend.service.ManagerDashboardService;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/manager/dashboard")
public class ManagerDashboardController {

    private final ManagerDashboardService
            dashboardService;

    public ManagerDashboardController(
            ManagerDashboardService dashboardService) {

        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ResponseEntity<DashboardResponse>
            getDashboard() {

        return noStore(
                dashboardService.getDashboard());
    }

    @GetMapping("/summary")
    public ResponseEntity<Map<String, Object>>
            getSummary() {

        return noStore(
                dashboardService.getSummary());
    }

    @GetMapping("/appointments/daily")
    public ResponseEntity<List<Map<String, Object>>>
            getAppointmentTrends() {

        return noStore(
                dashboardService
                    .getAppointmentTrends());
    }

    @GetMapping("/appointments/by-type")
    public ResponseEntity<List<Map<String, Object>>>
            getAppointmentsByType() {

        return noStore(
                dashboardService
                    .getAppointmentsByType());
    }

    @GetMapping("/no-show")
    public ResponseEntity<Map<String, Object>>
            getNoShowStatistics() {

        return noStore(
                dashboardService
                    .getNoShowStatistics());
    }

    @GetMapping("/revenue")
    public ResponseEntity<List<Map<String, Object>>>
            getRevenueByDate() {

        return noStore(
                dashboardService
                    .getRevenueByDate());
    }

    @GetMapping("/top-doctors")
    public ResponseEntity<List<Map<String, Object>>>
            getTopDoctors() {

        return noStore(
                dashboardService
                    .getTopDoctors());
    }

    @GetMapping("/ratings")
    public ResponseEntity<List<Map<String, Object>>>
            getDoctorRatings() {

        return noStore(
                dashboardService
                    .getDoctorRatings());
    }

    @GetMapping("/sessions/today")
    public ResponseEntity<List<Map<String, Object>>>
            getTodaySessions() {

        return noStore(
                dashboardService
                    .getTodaySessions());
    }

    private <T> ResponseEntity<T> noStore(T body) {

        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(body);
    }
}