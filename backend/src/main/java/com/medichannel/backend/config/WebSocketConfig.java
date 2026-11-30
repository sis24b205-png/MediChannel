package com.medichannel.backend.config;

import com.medichannel.backend.websocket.SecureWebSocketHandler;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final SecureWebSocketHandler handler;
    private final String[] allowedOrigins;

    public WebSocketConfig(
            SecureWebSocketHandler handler,
            @Value("${medichannel.websocket.allowed-origins}")
            String allowedOrigins) {

        this.handler = handler;

        this.allowedOrigins = java.util.Arrays
            .stream(allowedOrigins.split(","))
            .map(String::trim)
            .filter(origin -> !origin.isBlank())
            .toArray(String[]::new);

        if (this.allowedOrigins.length == 0 ||
                java.util.Arrays.asList(this.allowedOrigins).contains("*")) {
            throw new IllegalArgumentException(
                "Explicit WebSocket origins required");
        }
    }

    @Override
    public void registerWebSocketHandlers(
            WebSocketHandlerRegistry registry) {

        registry.addHandler(handler, "/ws/medichannel")
            .setAllowedOrigins(allowedOrigins);
    }
}