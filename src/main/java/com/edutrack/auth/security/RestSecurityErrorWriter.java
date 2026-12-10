package com.edutrack.auth.security;

import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;

/** Filtr darajasidagi xatolarni (401, 403) ham yagona ErrorResponse formatida yozadi. */
@Component
@RequiredArgsConstructor
public class RestSecurityErrorWriter {

    /** Obyektni JSON'ga aylantirish uchun */
    private final ObjectMapper objectMapper;

    /** Javobga status va ErrorResponse JSON'ini yozadi */
    public void write(HttpServletRequest request, HttpServletResponse response,
                      ErrorCode code, String message) throws IOException {
        response.setStatus(code.getStatus().value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        ErrorResponse body = new ErrorResponse(
                false, code.name(), message, null, Instant.now(), request.getRequestURI());
        objectMapper.writeValue(response.getWriter(), body);
    }
}