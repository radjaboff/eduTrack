package com.edutrack.auth.service;

import com.edutrack.auth.config.JwtProperties;
import com.edutrack.auth.domain.RefreshToken;
import com.edutrack.auth.dto.LoginRequest;
import com.edutrack.auth.dto.RefreshRequest;
import com.edutrack.auth.dto.TokenResponse;
import com.edutrack.auth.dto.UserInfoResponse;
import com.edutrack.auth.repository.RefreshTokenRepository;
import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.auth.security.JwtService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.user.domain.User;
import com.edutrack.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.edutrack.auth.dto.ChangePasswordRequest;
import com.edutrack.common.exception.FieldValidationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

/** Login, tokenni yangilash, logout va joriy foydalanuvchi ma'lumoti. */
@Service
@RequiredArgsConstructor
public class AuthService {

    /** Telefon va parolni tekshiruvchi menejer */
    private final AuthenticationManager authenticationManager;

    /** Parolni tekshirish va shifrlash uchun */
    private final PasswordEncoder passwordEncoder;

    /** Foydalanuvchilar ombori */
    private final UserRepository userRepository;

    /** Refresh tokenlar ombori */
    private final RefreshTokenRepository refreshTokenRepository;

    /** Access token yaratuvchi servis */
    private final JwtService jwtService;

    /** Token muddati sozlamalari */
    private final JwtProperties jwtProperties;

    /** Login urinishlari limitini boshqaradi */
    private final LoginRateLimiter loginRateLimiter;

    /** Refresh token tasodifiy qiymatini yaratish uchun xavfsiz generator */
    private final SecureRandom secureRandom = new SecureRandom();

    /** Telefon va parol bo'yicha tizimga kiritadi, token juftligini qaytaradi */
    @Transactional
    public TokenResponse login(LoginRequest request, String remoteAddress) {
        loginRateLimiter.registerAttempt(remoteAddress, request.phone());
        Authentication authentication;
        try {
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.phone(), request.password()));
        } catch (DisabledException | LockedException e) {
            throw new AppException(ErrorCode.ACCESS_DENIED, "Akkaunt bloklangan yoki markaz to'xtatilgan");
        } catch (AuthenticationException e) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Telefon yoki parol noto'g'ri");
        }
        AuthPrincipal principal = (AuthPrincipal) authentication.getPrincipal();
        loginRateLimiter.clear(remoteAddress, request.phone());
        User user = userRepository.findById(principal.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("Foydalanuvchi", principal.getUserId()));
        return issueTokens(user);
    }

    /** Refresh token bo'yicha yangi token juftligini beradi; eski refresh token bekor qilinadi */
    @Transactional
    public TokenResponse refresh(RefreshRequest request) {
        RefreshToken stored = refreshTokenRepository.findByTokenHashForUpdate(sha256Hex(request.refreshToken()))
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHORIZED, "Refresh token noto'g'ri"));
        if (stored.isRevoked() || !stored.getExpiresAt().isAfter(Instant.now())) {
            throw new AppException(ErrorCode.UNAUTHORIZED, "Refresh token muddati tugagan yoki bekor qilingan");
        }
        User user = stored.getUser();
        AuthPrincipal principal = AuthPrincipal.fromUser(user);
        if (user.isDeleted() || !principal.isEnabled() || !principal.isAccountNonLocked()) {
            throw new AppException(ErrorCode.ACCESS_DENIED, "Akkaunt bloklangan yoki markaz to'xtatilgan");
        }
        // Bir martalik ishlatish: eski tokenni bekor qilib, yangisini beramiz (rotation)
        stored.setRevoked(true);
        return issueTokens(user);
    }

    /** Refresh tokenni bekor qiladi (token topilmasa ham xato bermaydi) */
    @Transactional
    public void logout(RefreshRequest request) {
        refreshTokenRepository.findByTokenHash(sha256Hex(request.refreshToken()))
                .ifPresent(token -> token.setRevoked(true));
    }

    /** Joriy foydalanuvchi ma'lumotini qaytaradi */
    @Transactional(readOnly = true)
    public UserInfoResponse me(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Foydalanuvchi", userId));
        return UserInfoResponse.from(user);
    }

    /** Access va yangi refresh token yaratadi, refresh'ning hash'ini bazaga yozadi */
    private TokenResponse issueTokens(User user) {
        String accessToken = jwtService.generateAccessToken(AuthPrincipal.fromUser(user));
        String rawRefreshToken = generateRefreshTokenValue();
        RefreshToken entity = RefreshToken.builder()
                .user(user)
                .tokenHash(sha256Hex(rawRefreshToken))
                .expiresAt(Instant.now().plusMillis(jwtProperties.refreshTokenExpirationMs()))
                .revoked(false)
                .build();
        refreshTokenRepository.save(entity);
        return new TokenResponse(accessToken, rawRefreshToken, "Bearer",
                jwtService.accessTokenTtlSeconds(), UserInfoResponse.from(user));
    }

    /** 32 baytli tasodifiy qiymat yaratadi (URL uchun xavfsiz Base64) */
    private String generateRefreshTokenValue() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    /** Matnning SHA-256 hash'ini hex ko'rinishda qaytaradi */
    private String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            // Har bir JVM'da SHA-256 bor, shuning uchun bu holat amalda bo'lmaydi
            throw new IllegalStateException("SHA-256 mavjud emas", e);
        }
    }


    /** Joriy foydalanuvchi parolini o'zgartiradi; barcha refresh tokenlar bekor qilinadi (qaytadan kirish kerak) */
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Foydalanuvchi", userId));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw new FieldValidationException("currentPassword", "Joriy parol noto'g'ri");
        }
        if (request.currentPassword().equals(request.newPassword())) {
            throw new FieldValidationException("newPassword", "Yangi parol joriy paroldan farq qilishi kerak");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        refreshTokenRepository.revokeAllByUserId(userId);
    }
}
