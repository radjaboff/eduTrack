package com.edutrack.auth.security;

import com.edutrack.common.exception.ErrorCode;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/** Foydalanuvchi kirgan, lekin bu manzilga ruxsati yo'q bo'lsa 403 javobini qaytaradi. */
@Component
@RequiredArgsConstructor
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    /** 403 javobini yozuvchi yordamchi */
    private final RestSecurityErrorWriter errorWriter;

    /** Ruxsat rad etilganda chaqiriladi */
    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response,
                       AccessDeniedException accessDeniedException) throws IOException {
        errorWriter.write(request, response, ErrorCode.ACCESS_DENIED, "Bu amal uchun ruxsat yo'q");
    }
}