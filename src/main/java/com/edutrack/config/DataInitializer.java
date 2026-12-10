package com.edutrack.config;

import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Ilova ishga tushganda SUPER_ADMIN yo'q bo'lsa, .env dagi ma'lumot bilan yaratadi. */
@Slf4j
@Component
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    /** Foydalanuvchilar ombori */
    private final UserRepository userRepository;

    /** Parolni shifrlash uchun */
    private final PasswordEncoder passwordEncoder;

    /** Super admin telefoni (.env: SUPER_ADMIN_PHONE) */
    @Value("${app.bootstrap.super-admin-phone:}")
    private String superAdminPhone;

    /** Super admin paroli (.env: SUPER_ADMIN_PASSWORD) */
    @Value("${app.bootstrap.super-admin-password:}")
    private String superAdminPassword;

    /** Ishga tushganda bir marta chaqiriladi */
    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByRole(Role.SUPER_ADMIN)) {
            return;
        }
        if (superAdminPhone.isBlank() || superAdminPassword.isBlank()) {
            log.warn("SUPER_ADMIN yaratilmadi: .env da SUPER_ADMIN_PHONE va SUPER_ADMIN_PASSWORD yo'q");
            return;
        }
        User superAdmin = User.builder()
                .firstName("Super")
                .lastName("Admin")
                .phone(superAdminPhone)
                .passwordHash(passwordEncoder.encode(superAdminPassword))
                .role(Role.SUPER_ADMIN)
                .build();
        userRepository.save(superAdmin);
        log.info("SUPER_ADMIN boshlang'ich hisob yaratildi");
    }
}
