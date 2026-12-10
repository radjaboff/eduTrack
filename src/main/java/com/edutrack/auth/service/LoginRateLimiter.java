package com.edutrack.auth.service;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicInteger;

/** Brute-force urinishlarini IP va login juftligi bo'yicha cheklaydi. */
@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 5;
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private final Cache<AttemptKey, AtomicInteger> attempts = Caffeine.newBuilder()
            .expireAfterWrite(WINDOW)
            .maximumSize(50_000)
            .build();

    /** Oynadagi urinishlar sonini oshiradi; limitdan oshsa 429 qaytaradi. */
    public void registerAttempt(String remoteAddress, String login) {
        AttemptKey key = new AttemptKey(normalize(remoteAddress), normalize(login));
        int count = attempts.get(key, ignored -> new AtomicInteger()).incrementAndGet();
        if (count > MAX_ATTEMPTS) {
            throw new AppException(ErrorCode.RATE_LIMITED,
                    "Login urinishlari limiti tugadi. 15 daqiqadan keyin qayta urinib ko'ring");
        }
    }

    /** Muvaffaqiyatli login'dan so'ng shu IP va login juftligi hisoblagichini tozalaydi. */
    public void clear(String remoteAddress, String login) {
        attempts.invalidate(new AttemptKey(normalize(remoteAddress), normalize(login)));
    }

    private String normalize(String value) {
        return value == null ? "unknown" : value.strip().toLowerCase(Locale.ROOT);
    }

    private record AttemptKey(String remoteAddress, String login) {
    }
}
