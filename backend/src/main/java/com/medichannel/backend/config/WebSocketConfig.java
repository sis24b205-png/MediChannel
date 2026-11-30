package com.medichannel.backend.config;

import com.medichannel.backend.websocket.SecureWebSocketHandler;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.*;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final SecureWebSocketHandler handler;

    public WebSocketConfig(
            SecureWebSocketHandler handler) {

        this.handler = handler;
    }

    @Override
    public void registerWebSocketHandlers(
            WebSocketHandlerRegistry registry) {

        registry.addHandler(handler, "/ws/medichannel")
            .setAllowedOrigins(
                "http://localhost:3000",
                "http://127.0.0.1:3000"
            );
    }
}