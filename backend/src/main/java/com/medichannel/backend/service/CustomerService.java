package com.medichannel.backend.service;

import com.medichannel.backend.dto.*;
import com.medichannel.backend.entity.*;
import com.medichannel.backend.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.net.InetAddress;
import java.time.*;
import java.util.*;

@Service
public class CustomerService {

    private static final ZoneId COLOMBO =
        ZoneId.of("Asia/Colombo");

    private final PatientRepository patients;
    private final UserRepository users;
    private final DoctorRepository doctors;
    private final SpecialisationRepository specialisations;
    private final SessionRepository sessions;
    private final RoomRepository rooms;
    private final EncryptionService encryption;
    private final AuditLogService audit;

    public CustomerService(
            PatientRepository patients,
            UserRepository users,
            DoctorRepository doctors,
            SpecialisationRepository specialisations,
            SessionRepository sessions,
            RoomRepository rooms,
            EncryptionService encryption,
            AuditLogService audit) {

        this.patients = patients;
        this.users = users;
        this.doctors = doctors;
        this.specialisations = specialisations;
        this.sessions = sessions;
        this.rooms = rooms;
        this.encryption = encryption;
        this.audit = audit;
    }

    private User requireCustomer(Long userId, boolean lock) {

        User user = (lock
            ? users.findOneByUserId(userId)
            : users.findById(userId))
            .orElseThrow(() -> error(
                HttpStatus.FORBIDDEN, "Access denied"));

        if (!user.isActive()
                || !"CUSTOMER".equals(user.getRole())
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                    && user.getLockedUntil()
                        .isAfter(OffsetDateTime.now()))) {

            throw error(
                HttpStatus.FORBIDDEN, "Access denied");
        }

        return user;
    }

    private Patient requirePatient(Long userId) {

        return patients.findByUserId(userId)
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Patient profile not found"));
    }

    @Transactional(readOnly = true)
    public CustomerProfileResponse getProfile(Long userId) {

        User user = requireCustomer(userId, false);

        return profileResponse(
            user, requirePatient(userId));
    }

    @Transactional
    public CustomerProfileResponse updateProfile(
            Long userId,
            CustomerProfileUpdateRequest request,
            InetAddress ip) {

        User user = requireCustomer(userId, true);
        Patient patient = requirePatient(userId);

        patient.setFullNameEncrypted(
            encryption.encrypt(request.fullName().trim()));

        patient.setGender(request.gender().trim());

        patient.setPhoneEncrypted(
            encryption.encrypt(request.phone()));

        patient.setAddressEncrypted(
            encryption.encrypt(request.address().trim()));

        patients.save(patient);

        audit.record(
            userId,
            "CUSTOMER_PROFILE_UPDATED",
            "PATIENT",
            patient.getPatientId(),
            "SUCCESS",
            ip);

        return profileResponse(user, patient);
    }

    private CustomerProfileResponse profileResponse(
            User user, Patient patient) {

        return new CustomerProfileResponse(
            patient.getPatientId(),
            user.getUserId(),
            encryption.decrypt(patient.getFullNameEncrypted()),
            encryption.decrypt(patient.getNicEncrypted()),
            encryption.decrypt(patient.getDateOfBirthEncrypted()),
            patient.getGender(),
            encryption.decrypt(patient.getPhoneEncrypted()),
            encryption.decrypt(user.getEmailEncrypted()),
            encryption.decrypt(patient.getAddressEncrypted())
        );
    }

    @Transactional(readOnly = true)
    public List<CustomerSpecialisationResponse>
            getSpecialisations(Long userId) {

        requireCustomer(userId, false);

        return specialisations
            .findByActiveTrueOrderByNameAsc()
            .stream()
            .map(s -> new CustomerSpecialisationResponse(
                s.getSpecialisationId(),
                s.getName(),
                s.getDescription()))
            .toList();
    }

    private boolean doctorAvailable(Doctor doctor) {

        return doctor.isActive()
            && users.findById(doctor.getUserId())
                .filter(u -> u.isActive()
                    && "DOCTOR".equals(u.getRole()))
                .isPresent()
            && specialisations
                .findById(doctor.getSpecialisationId())
                .filter(Specialisation::isActive)
                .isPresent();
    }

    private CustomerDoctorResponse doctorResponse(
            Doctor doctor) {

        Specialisation spec = specialisations
            .findById(doctor.getSpecialisationId())
            .orElseThrow();

        return new CustomerDoctorResponse(
            doctor.getDoctorId(),
            doctor.getFullName(),
            doctor.getSpecialisationId(),
            spec.getName(),
            doctor.getSlmcRegistrationNumber(),
            doctor.getQualifications(),
            doctor.getConsultationFee(),
            doctor.getBio()
        );
    }

    @Transactional(readOnly = true)
    public List<CustomerDoctorResponse> getDoctors(
            Long userId,
            String search,
            Long specialisationId) {

        requireCustomer(userId, false);

        String keyword = search == null
            ? ""
            : search.trim().toLowerCase(Locale.ROOT);

        if (keyword.length() > 150
                || (specialisationId != null
                    && specialisationId <= 0)) {

            throw error(
                HttpStatus.BAD_REQUEST,
                "Invalid search parameters");
        }

        return doctors.findAll().stream()
            .filter(this::doctorAvailable)
            .filter(d -> specialisationId == null
                || specialisationId.equals(
                    d.getSpecialisationId()))
            .filter(d -> d.getFullName()
                .toLowerCase(Locale.ROOT)
                .contains(keyword))
            .sorted(Comparator.comparing(
                Doctor::getFullName))
            .map(this::doctorResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public CustomerDoctorResponse getDoctor(
            Long userId, Long doctorId) {

        requireCustomer(userId, false);

        Doctor doctor = doctors.findById(doctorId)
            .filter(this::doctorAvailable)
            .orElseThrow(() -> error(
                HttpStatus.NOT_FOUND,
                "Doctor not found"));

        return doctorResponse(doctor);
    }

    private OffsetDateTime bookingCutoff(Session session) {

        return "PHYSICAL".equals(session.getSessionType())
            ? session.getStartsAt().minusHours(1)
            : session.getStartsAt().minusMinutes(30);
    }

    private OffsetDateTime local(OffsetDateTime time) {

        return time.atZoneSameInstant(COLOMBO)
            .toOffsetDateTime();
    }

    private boolean sessionAvailable(
            Session session, OffsetDateTime now) {

        if (!"OPEN".equals(session.getStatus())
                || !now.isBefore(bookingCutoff(session))
                || session.getLastIssuedNumber()
                    >= session.getMaxPatients()) {

            return false;
        }

        if (!doctors.findById(session.getDoctorId())
                .filter(this::doctorAvailable)
                .isPresent()) {

            return false;
        }

        if ("PHYSICAL".equals(session.getSessionType())) {

            return session.getRoomId() != null
                && rooms.findById(session.getRoomId())
                    .filter(Room::isActive)
                    .isPresent();
        }

        return "ONLINE".equals(session.getSessionType())
            && session.getRoomId() == null;
    }

    @Transactional(readOnly = true)
    public List<CustomerSessionResponse> getSessions(
            Long userId,
            Long doctorId,
            String sessionType,
            LocalDate date) {

        requireCustomer(userId, false);

        String type = sessionType == null
            ? null
            : sessionType.trim().toUpperCase(Locale.ROOT);

        if ((doctorId != null && doctorId <= 0)
                || (type != null
                    && !Set.of("PHYSICAL", "ONLINE")
                        .contains(type))) {

            throw error(
                HttpStatus.BAD_REQUEST,
                "Invalid session filter");
        }

        OffsetDateTime now = OffsetDateTime.now(COLOMBO);

        List<Session> source = doctorId == null
            ? sessions.findAll()
            : sessions.findByDoctorId(doctorId);

        return source.stream()
            .filter(s -> type == null
                || type.equals(s.getSessionType()))
            .filter(s -> date == null
                || date.equals(
                    local(s.getStartsAt()).toLocalDate()))
            .filter(s -> sessionAvailable(s, now))
            .sorted(Comparator.comparing(
                Session::getStartsAt))
            .map(this::sessionResponse)
            .toList();
    }

    private CustomerSessionResponse sessionResponse(
            Session session) {

        Doctor doctor = doctors
            .findById(session.getDoctorId())
            .orElseThrow();

        return new CustomerSessionResponse(
            session.getSessionId(),
            session.getDoctorId(),
            doctor.getFullName(),
            session.getRoomId(),
            session.getSessionType(),
            local(session.getStartsAt()),
            local(session.getEndsAt()),
            local(session.getStartsAt()
                .plusMinutes(session.getDelayMinutes())),
            local(session.getEndsAt()
                .plusMinutes(session.getDelayMinutes())),
            local(bookingCutoff(session)),
            session.getMaxPatients(),
            Math.max(0, session.getMaxPatients()
                - session.getLastIssuedNumber()),
            session.getMinutesPerPatient(),
            session.getDelayMinutes(),
            session.getFee(),
            session.getStatus()
        );
    }

    private ResponseStatusException error(
            HttpStatus status, String message) {

        return new ResponseStatusException(status, message);
    }
}