package com.medichannel.backend.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;

import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class LoginRateLimitService {

    private static final int MAX_REQUESTS = 30;

    private final Cache<String, AtomicInteger> attempts =
        Caffeine.newBuilder()
            .expireAfterWrite(Duration.ofSeconds(60))
            .maximumSize(10000)
            .build();

    public void check(String ipAddress) {

        AtomicInteger counter = attempts.get(
            ipAddress,
            key -> new AtomicInteger(0));

        if (counter.incrementAndGet() > MAX_REQUESTS) {

            throw new ResponseStatusException(
                HttpStatus.TOO_MANY_REQUESTS,
                "Too many login requests");
        }
    }
}