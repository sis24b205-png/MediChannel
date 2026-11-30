package com.medichannel.backend.websocket;

import org.springframework.stereotype.Component;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Component
public class SecureWebSocketHandler
        extends TextWebSocketHandler {

    private final WebSocketAuthService authService;

    private record Connection(
        WebSocketSession session,
        Jwt jwt,
        Long userId
    ) {}

    private final Map<String, Connection> connections =
        new ConcurrentHashMap<>();

    public SecureWebSocketHandler(
            WebSocketAuthService authService) {

        this.authService = authService;
    }

    @Override
    public void afterConnectionEstablished(
            WebSocketSession session) throws Exception {

        session.setTextMessageSizeLimit(8192);

        session.sendMessage(new TextMessage(
            "{\"type\":\"AUTH_REQUIRED\"}"));
    }

    @Override
    protected void handleTextMessage(
            WebSocketSession session,
            TextMessage message) throws Exception {

        try {

            Connection existing =
                connections.get(session.getId());

            if (existing != null) {

                authService.validate(existing.jwt());

                if ("PING".equals(message.getPayload())) {

                    existing.session().sendMessage(
                        new TextMessage(
                            "{\"type\":\"PONG\"}"));

                    return;
                }

                throw new SecurityException("Invalid command");
            }

            String payload = message.getPayload();

            if (!payload.startsWith("Bearer ")) {
                throw new SecurityException("Access denied");
            }

            Jwt jwt = authService.authenticate(
                payload.substring(7));

            Long userId = authService.validate(jwt);

            WebSocketSession safeSession =
                new ConcurrentWebSocketSessionDecorator(
                    session, 5000, 65536);

            connections.put(
                session.getId(),
                new Connection(safeSession, jwt, userId));

            safeSession.sendMessage(new TextMessage(
                "{\"type\":\"AUTH_SUCCESS\"}"));

        } catch (Exception ex) {

            connections.remove(session.getId());

            session.close(CloseStatus.POLICY_VIOLATION);
        }
    }

    public void notifyUser(Long userId) {

        for (Connection connection : connections.values()) {

            if (!connection.userId().equals(userId)) {
                continue;
            }

            try {

                authService.validate(connection.jwt());

                if (connection.session().isOpen()) {

                    connection.session().sendMessage(
                        new TextMessage(
                            "{\"type\":\"DATA_UPDATED\"}"));
                }

            } catch (Exception ex) {

                connections.remove(
                    connection.session().getId());

                try {
                    connection.session().close(
                        CloseStatus.POLICY_VIOLATION);
                } catch (Exception ignored) {
                }
            }
        }
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status) {

        connections.remove(session.getId());
    }

    @Override
    public void handleTransportError(
            WebSocketSession session,
            Throwable exception) throws Exception {

        connections.remove(session.getId());

        if (session.isOpen()) {
            session.close(CloseStatus.SERVER_ERROR);
        }
    }
}