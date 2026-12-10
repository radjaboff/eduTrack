package com.edutrack.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * application.yaml dagi app.jwt.* sozlamalari.
 *
 * @param secret                   JWT imzo kaliti (Base64)
 * @param accessTokenExpirationMs  access token umri (millisekund)
 * @param refreshTokenExpirationMs refresh token umri (millisekund)
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long accessTokenExpirationMs, long refreshTokenExpirationMs) {
}