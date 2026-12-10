package com.edutrack.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.context.annotation.Bean;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import com.edutrack.auth.security.AuthPrincipal;

import java.util.Optional;

/**
 * JPA audit mexanizmini yoqadi (BaseEntity'dagi createdAt/updatedAt shu bilan to'ldiriladi).
 */
@Configuration
@EnableJpaAuditing(auditorAwareRef = "auditorProvider")
public class JpaAuditingConfig {

    /** Audit maydonlari uchun joriy JWT foydalanuvchisini beradi. */
    @Bean
    public AuditorAware<Long> auditorProvider() {
        return () -> Optional.ofNullable(SecurityContextHolder.getContext().getAuthentication())
                .filter(Authentication::isAuthenticated)
                .map(Authentication::getPrincipal)
                .filter(AuthPrincipal.class::isInstance)
                .map(AuthPrincipal.class::cast)
                .map(AuthPrincipal::getUserId);
    }
}
