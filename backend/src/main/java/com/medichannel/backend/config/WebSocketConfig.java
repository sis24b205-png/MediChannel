package com.medichannel.backend.config;

import com.medichannel.backend.websocket.SecureWebSocketHandler;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.web.socket.config.annotation.*;

import java.net.URI;
import java.util.Arrays;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final SecureWebSocketHandler handler;
    private final String[] allowedOrigins;

    public WebSocketConfig(
            SecureWebSocketHandler handler,
            @Value("${medichannel.websocket.allowed-origins}")
            String allowedOrigins,
            Environment environment) {

        this.handler = handler;

        boolean production =
            environment.acceptsProfiles(Profiles.of("prod"));

        this.allowedOrigins = Arrays
            .stream(allowedOrigins.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isBlank())
            .distinct()
            .toArray(String[]::new);

        if (this.allowedOrigins.length == 0) {
            throw new IllegalArgumentException(
                "Explicit WebSocket origins required");
        }

        for (String origin : this.allowedOrigins) {
            validateOrigin(origin, production);
        }
    }

    private void validateOrigin(
            String origin, boolean production) {

        URI uri = URI.create(origin);

        String scheme = uri.getScheme();

        boolean https = "https".equalsIgnoreCase(scheme);
        boolean http = "http".equalsIgnoreCase(scheme);

        if ((!https && !http)
                || uri.getHost() == null
                || uri.getUserInfo() != null
                || uri.getQuery() != null
                || uri.getFragment() != null
                || (uri.getPath() != null
                    && !uri.getPath().isEmpty())
                || origin.contains("*")
                || uri.getPort() > 65535) {

            throw new IllegalArgumentException(
                "Invalid WebSocket origin");
        }

        if (production && !https) {
            throw new IllegalArgumentException(
                "Production WebSocket origins must use HTTPS");
        }
    }

    @Override
    public void registerWebSocketHandlers(
            WebSocketHandlerRegistry registry) {

        registry.addHandler(handler, "/ws/medichannel")
            .setAllowedOrigins(allowedOrigins);
    }
}