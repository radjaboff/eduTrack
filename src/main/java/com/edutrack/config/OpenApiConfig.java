package com.edutrack.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

/**
 * Swagger (OpenAPI) sozlamasi: hujjat sarlavhasi va JWT "Authorize" tugmasi.
 */
@Configuration
@OpenAPIDefinition(
        // Hujjat haqida umumiy ma'lumot
        info = @Info(
                title = "EduTrack API",
                version = "1.0",
                description = "O'quv markazlar uchun boshqaruv tizimi (LMS/CRM) REST API"
        ),
        // Barcha endpointlar standart holda bearerAuth sxemasini talab qiladi
        security = @SecurityRequirement(name = "bearerAuth")
)
@SecurityScheme(
        name = "bearerAuth",              // Yuqoridagi nom bilan bir xil bo'lishi shart
        type = SecuritySchemeType.HTTP,   // HTTP autentifikatsiya turi
        scheme = "bearer",                // Authorization: Bearer <token>
        bearerFormat = "JWT"              // Token formati
)
public class OpenApiConfig {
}