package com.edutrack.auth.security;

import com.edutrack.common.exception.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

/** Token yo'q, noto'g'ri yoki muddati o'tgan bo'lsa 401 javobini qaytaradi. */
@Component
@RequiredArgsConstructor
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    /** Filtr xatosini so'rov atributida saqlash uchun kalit nomi */
    public static final String AUTH_ERROR_ATTRIBUTE = "auth_error_code";

    /** 401 javobini yozuvchi yordamchi */
    private final RestSecurityErrorWriter errorWriter;

    /** Autentifikatsiya muvaffaqiyatsiz bo'lganda chaqiriladi */
    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response,
                         AuthenticationException authException) throws IOException {
        // Filtr token muddati tugaganini aniqlagan bo'lsa, TOKEN_EXPIRED qaytaramiz
        boolean expired = request.getAttribute(AUTH_ERROR_ATTRIBUTE) == ErrorCode.TOKEN_EXPIRED;
        ErrorCode code = expired ? ErrorCode.TOKEN_EXPIRED : ErrorCode.UNAUTHORIZED;
        String message = expired ? "Token muddati tugagan" : "Autentifikatsiya talab qilinadi";
        errorWriter.write(request, response, code, message);
    }
}