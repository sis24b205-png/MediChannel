package com.medichannel.backend.repository;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;

@Repository
public class DashboardReportRepository {

    private final JdbcTemplate jdbcTemplate;

    public DashboardReportRepository(
            JdbcTemplate jdbcTemplate) {

        this.jdbcTemplate = jdbcTemplate;
    }

    public Map<String, Object> getSummary() {

        return jdbcTemplate.queryForMap("""
            SELECT
                (SELECT COUNT(*)
                 FROM public.doctors)
                    AS total_doctors,

                (SELECT COUNT(*)
                 FROM public.patients)
                    AS total_patients,

                (SELECT COUNT(*)
                 FROM public.sessions)
                    AS total_sessions,

                (SELECT COUNT(*)
                 FROM public.appointments)
                    AS total_appointments,

                (SELECT COUNT(*)
                 FROM public.feedback
                 WHERE moderation_status = 'APPROVED')
                    AS approved_feedback,

                (SELECT COUNT(*)
                 FROM public.appointments
                 WHERE payment_status = 'PAID')
                    AS paid_appointments,

                (SELECT COALESCE(SUM(booked_fee), 0)
                 FROM public.appointments
                 WHERE payment_status = 'PAID')
                    AS total_revenue,

                (SELECT COUNT(*)
                 FROM public.sessions
                 WHERE
                    (starts_at AT TIME ZONE
                        'Asia/Colombo')::DATE =
                    (CURRENT_TIMESTAMP AT TIME ZONE
                        'Asia/Colombo')::DATE)
                    AS today_sessions,

                (SELECT COUNT(*)
                 FROM public.appointments a
                 JOIN public.sessions s
                    ON s.session_id = a.session_id
                 WHERE
                    (s.starts_at AT TIME ZONE
                        'Asia/Colombo')::DATE =
                    (CURRENT_TIMESTAMP AT TIME ZONE
                        'Asia/Colombo')::DATE)
                    AS today_appointments,

                (SELECT COALESCE(SUM(booked_fee), 0)
                 FROM public.appointments
                 WHERE payment_status = 'PAID'
                 AND
                    (paid_at AT TIME ZONE
                        'Asia/Colombo')::DATE =
                    (CURRENT_TIMESTAMP AT TIME ZONE
                        'Asia/Colombo')::DATE)
                    AS today_revenue
            """);
    }

    public List<Map<String, Object>>
            getAppointmentTrends() {

        return jdbcTemplate.queryForList("""
            SELECT
                (s.starts_at AT TIME ZONE
                    'Asia/Colombo')::DATE
                    AS session_date,

                COUNT(*) AS total_appointments,

                COUNT(*) FILTER (
                    WHERE a.status = 'CANCELLED'
                ) AS cancelled_appointments,

                COUNT(*) FILTER (
                    WHERE a.status <> 'CANCELLED'
                ) AS non_cancelled_appointments

            FROM public.appointments a

            JOIN public.sessions s
                ON s.session_id = a.session_id

            GROUP BY session_date

            ORDER BY session_date
            """);
    }

    public List<Map<String, Object>>
            getAppointmentsByType() {

        return jdbcTemplate.queryForList("""
            SELECT
                types.session_type,

                COUNT(a.appointment_id)
                    AS total_appointments,

                COUNT(a.appointment_id) FILTER (
                    WHERE a.status = 'CANCELLED'
                ) AS cancelled_appointments,

                COUNT(a.appointment_id) FILTER (
                    WHERE a.status <> 'CANCELLED'
                ) AS non_cancelled_appointments

            FROM (
                VALUES ('PHYSICAL'), ('ONLINE')
            ) AS types(session_type)

            LEFT JOIN public.sessions s
                ON s.session_type = types.session_type

            LEFT JOIN public.appointments a
                ON a.session_id = s.session_id

            GROUP BY types.session_type

            ORDER BY types.session_type
            """);
    }

    public Map<String, Object>
            getNoShowStatistics() {

        return jdbcTemplate.queryForMap("""
            SELECT

                COUNT(*) FILTER (
                    WHERE status = 'COMPLETED'
                ) AS completed_count,

                COUNT(*) FILTER (
                    WHERE status = 'NO_SHOW'
                ) AS no_show_count,

                ROUND(
                    100.0 * COUNT(*) FILTER (
                        WHERE status = 'NO_SHOW'
                    )
                    / NULLIF(
                        COUNT(*) FILTER (
                            WHERE status IN (
                                'COMPLETED',
                                'NO_SHOW'
                            )
                        ),
                        0
                    ),
                    2
                ) AS no_show_percentage

            FROM public.appointments
            """);
    }

    public List<Map<String, Object>>
            getRevenueByDate() {

        return jdbcTemplate.queryForList("""
            SELECT

                (paid_at AT TIME ZONE
                    'Asia/Colombo')::DATE
                    AS payment_date,

                COUNT(*) AS paid_appointments,

                SUM(booked_fee)
                    AS gross_collected_lkr,

                COALESCE(
                    SUM(booked_fee) FILTER (
                        WHERE payment_method = 'CASH'
                    ), 0
                ) AS cash_collected_lkr,

                COALESCE(
                    SUM(booked_fee) FILTER (
                        WHERE payment_method = 'CARD'
                    ), 0
                ) AS card_collected_lkr

            FROM public.appointments

            WHERE payment_status = 'PAID'

            GROUP BY payment_date

            ORDER BY payment_date
            """);
    }

    public List<Map<String, Object>>
            getTopDoctors() {

        return jdbcTemplate.queryForList("""
            SELECT

                d.doctor_id,

                d.full_name AS doctor_name,

                COUNT(*)
                    AS non_cancelled_appointments

            FROM public.doctors d

            JOIN public.sessions s
                ON s.doctor_id = d.doctor_id

            JOIN public.appointments a
                ON a.session_id = s.session_id

            WHERE a.status <> 'CANCELLED'

            GROUP BY d.doctor_id, d.full_name

            ORDER BY
                non_cancelled_appointments DESC,
                d.doctor_id

            LIMIT 10
            """);
    }

    public List<Map<String, Object>>
            getDoctorRatings() {

        return jdbcTemplate.queryForList("""
            SELECT

                d.doctor_id,

                d.full_name AS doctor_name,

                COUNT(f.feedback_id)
                    AS approved_feedback_count,

                ROUND(AVG(f.rating), 2)
                    AS average_rating

            FROM public.doctors d

            LEFT JOIN public.sessions s
                ON s.doctor_id = d.doctor_id

            LEFT JOIN public.appointments a
                ON a.session_id = s.session_id

            LEFT JOIN public.feedback f
                ON f.appointment_id = a.appointment_id
                AND f.moderation_status = 'APPROVED'

            GROUP BY d.doctor_id, d.full_name

            ORDER BY
                average_rating DESC NULLS LAST,
                d.doctor_id
            """);
    }

    public List<Map<String, Object>>
            getTodaySessions() {

        return jdbcTemplate.queryForList("""
            SELECT

                s.session_id,

                d.full_name AS doctor_name,

                s.session_type,

                r.room_number,

                s.starts_at,

                s.ends_at,

                s.delay_minutes,

                s.status,

                s.max_patients,

                s.last_issued_number,

                s.max_patients -
                    s.last_issued_number
                    AS unissued_numbers,

                s.now_serving_number,

                COUNT(a.appointment_id) FILTER (
                    WHERE a.status <> 'CANCELLED'
                ) AS non_cancelled_appointments

            FROM public.sessions s

            JOIN public.doctors d
                ON d.doctor_id = s.doctor_id

            LEFT JOIN public.rooms r
                ON r.room_id = s.room_id

            LEFT JOIN public.appointments a
                ON a.session_id = s.session_id

            WHERE
                (s.starts_at AT TIME ZONE
                    'Asia/Colombo')::DATE
                =
                (CURRENT_TIMESTAMP AT TIME ZONE
                    'Asia/Colombo')::DATE

            GROUP BY
                s.session_id,
                d.doctor_id,
                r.room_id

            ORDER BY
                s.starts_at,
                s.session_id
            """);
    }
}