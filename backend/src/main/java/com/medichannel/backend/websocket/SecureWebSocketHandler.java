package com.medichannel.backend.websocket;

import org.springframework.stereotype.Component;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;

import java.time.Instant;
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

    private record PendingConnection(
        WebSocketSession session,
        Instant deadline
    ) {}

    private final Map<String, Connection> connections =
        new ConcurrentHashMap<>();

    private final Map<String, PendingConnection> pending =
        new ConcurrentHashMap<>();

    public SecureWebSocketHandler(
            WebSocketAuthService authService) {

        this.authService = authService;
    }

    @Override
    public void afterConnectionEstablished(
            WebSocketSession session) throws Exception {

        session.setTextMessageSizeLimit(8192);

        pending.put(
            session.getId(),
            new PendingConnection(
                session, Instant.now().plusSeconds(10)));

        try {
            session.sendMessage(new TextMessage(
                "{\"type\":\"AUTH_REQUIRED\"}"));
        } catch (Exception ex) {
            closeConnection(session);
        }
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

            PendingConnection waiting =
                pending.get(session.getId());

            if (waiting == null ||
                    !waiting.deadline().isAfter(Instant.now())) {
                throw new SecurityException("Authentication timeout");
            }

            String payload = message.getPayload();

            if (!payload.startsWith("Bearer ")) {
                throw new SecurityException("Access denied");
            }

            Jwt jwt = authService.authenticate(
                payload.substring(7));

            Long userId = authService.validate(jwt);

            if (!waiting.deadline().isAfter(Instant.now()) ||
                    !pending.remove(session.getId(), waiting)) {
                throw new SecurityException("Authentication timeout");
            }

            WebSocketSession safeSession =
                new ConcurrentWebSocketSessionDecorator(
                    session, 5000, 65536);

            safeSession.sendMessage(new TextMessage(
                "{\"type\":\"AUTH_SUCCESS\"}"));

            connections.put(
                session.getId(),
                new Connection(safeSession, jwt, userId));

            if (!session.isOpen()) {
                connections.remove(session.getId());
            }

        } catch (Exception ex) {
            closeConnection(session);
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
                } else {
                    closeConnection(connection.session());
                }

            } catch (Exception ex) {
                closeConnection(connection.session());
            }
        }
    }

    @Scheduled(fixedDelay = 1000)
    public void cleanupPendingConnections() {

        Instant now = Instant.now();

        pending.forEach((id, waiting) -> {

            if (!waiting.session().isOpen() ||
                    !waiting.deadline().isAfter(now)) {

                if (pending.remove(id, waiting)) {
                    closeConnection(waiting.session());
                }
            }
        });
    }

    @Scheduled(fixedDelay = 15000)
    public void cleanupAuthenticatedConnections() {

        for (Connection connection : connections.values()) {

            try {

                if (!connection.session().isOpen()) {
                    closeConnection(connection.session());
                    continue;
                }

                authService.validate(connection.jwt());

            } catch (Exception ex) {
                closeConnection(connection.session());
            }
        }
    }

    private void closeConnection(WebSocketSession session) {

        pending.remove(session.getId());

        Connection connection =
            connections.remove(session.getId());

        WebSocketSession target = connection == null
            ? session : connection.session();

        try {
            if (target.isOpen()) {
                target.close(CloseStatus.POLICY_VIOLATION);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void afterConnectionClosed(
            WebSocketSession session,
            CloseStatus status) {

        pending.remove(session.getId());
        connections.remove(session.getId());
    }

    @Override
    public void handleTransportError(
            WebSocketSession session,
            Throwable exception) {

        closeConnection(session);
    }
}