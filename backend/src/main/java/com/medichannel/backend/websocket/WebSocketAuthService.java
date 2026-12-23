package com.medichannel.backend.websocket;

import com.medichannel.backend.entity.User;
import com.medichannel.backend.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class WebSocketAuthService {

    private final JwtDecoder jwtDecoder;
    private final UserRepository userRepository;

    public WebSocketAuthService(
            JwtDecoder jwtDecoder,
            UserRepository userRepository) {

        this.jwtDecoder = jwtDecoder;
        this.userRepository = userRepository;
    }

    public Jwt authenticate(String token) {

        Jwt jwt = jwtDecoder.decode(token);

        validate(jwt);

        return jwt;
    }

    public Long validate(Jwt jwt) {

        if (jwt.getExpiresAt() == null
                || !jwt.getExpiresAt().isAfter(Instant.now())) {
            throw new SecurityException("Access denied");
        }

        Long userId = Long.valueOf(jwt.getSubject());

        User user = userRepository.findById(userId)
            .orElseThrow(() ->
                new SecurityException("Access denied"));

        if (!user.isActive()
                || user.isMustChangePassword()
                || (user.getLockedUntil() != null
                && user.getLockedUntil().isAfter(
                    OffsetDateTime.now()))) {

            throw new SecurityException("Access denied");
        }

        Object version = jwt.getClaims().get("token_version");

        if (!(version instanceof Integer
                || version instanceof Long)
                || ((Number) version).longValue()
                    != user.getTokenVersion()) {

            throw new SecurityException("Access denied");
        }

        List<String> roles =
            jwt.getClaimAsStringList("roles");

        if (roles == null
                || !roles.contains(user.getRole())
                || !List.of(
                    "DOCTOR",
                    "CUSTOMER",
                    "MANAGER"
                ).contains(user.getRole())) {

            throw new SecurityException("Access denied");
        }

        return userId;
    }
}