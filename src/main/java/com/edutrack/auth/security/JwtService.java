package com.edutrack.auth.security;

import com.edutrack.auth.config.JwtProperties;
import com.edutrack.user.domain.Role;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;

/** Access JWT token yaratish va tekshirish. */
@Service
public class JwtService {

    /** Token sozlamalari (kalit va muddatlar) */
    private final JwtProperties properties;

    /** Tokenni imzolash va tekshirish uchun maxfiy kalit */
    private final SecretKey signingKey;

    /** Base64 kalitni o'qib, imzo kalitini tayyorlaydi */
    public JwtService(JwtProperties properties) {
        this.properties = properties;
        this.signingKey = Keys.hmacShaKeyFor(Decoders.BASE64.decode(properties.secret()));
    }

    /** Foydalanuvchi uchun access token yaratadi (ichida userId, role, centerId) */
    public String generateAccessToken(AuthPrincipal principal) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + properties.accessTokenExpirationMs());
        return Jwts.builder()
                .subject(String.valueOf(principal.getUserId()))
                .claim("role", principal.getRole().name())
                .claim("centerId", principal.getCenterId())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    /** Tokenni tekshiradi (imzo va muddat) va ichidagi ma'lumotni qaytaradi; noto'g'ri bo'lsa xato tashlaydi */
    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    /** Token ichidagi ma'lumotdan AuthPrincipal yig'adi */
    public AuthPrincipal toPrincipal(Claims claims) {
        Long userId = Long.parseLong(claims.getSubject());
        Number centerNumber = claims.get("centerId", Number.class);
        Long centerId = centerNumber == null ? null : centerNumber.longValue();
        Role role = Role.valueOf(claims.get("role", String.class));
        return AuthPrincipal.fromClaims(userId, centerId, role);
    }

    /** Access token umri (soniyada); javobda frontendga beriladi */
    public long accessTokenTtlSeconds() {
        return properties.accessTokenExpirationMs() / 1000;
    }
}
