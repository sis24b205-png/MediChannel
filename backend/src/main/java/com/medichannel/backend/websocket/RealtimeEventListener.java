package com.medichannel.backend.websocket;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

@Component
public class RealtimeEventListener {

    private final SecureWebSocketHandler handler;

    public RealtimeEventListener(
            SecureWebSocketHandler handler) {

        this.handler = handler;
    }

    @TransactionalEventListener(
        phase = TransactionPhase.AFTER_COMMIT
    )
    public void handleUpdate(
            RealtimeUpdateEvent event) {

        handler.notifyUser(event.userId());
    }
}