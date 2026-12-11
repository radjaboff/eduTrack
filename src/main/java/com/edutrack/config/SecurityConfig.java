package com.edutrack.config;

import com.edutrack.auth.config.JwtProperties;
import com.edutrack.auth.security.JwtAuthenticationFilter;
import com.edutrack.auth.security.JwtService;
import com.edutrack.auth.security.RestAccessDeniedHandler;
import com.edutrack.auth.security.RestAuthenticationEntryPoint;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/** Xavfsizlik sozlamalari: JWT, rollar, CORS, ochiq manzillar. */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity // @PreAuthorize annotatsiyalarini yoqadi
@EnableConfigurationProperties(JwtProperties.class) // app.jwt.* sozlamalarini JwtProperties'ga bog'laydi
@RequiredArgsConstructor
public class SecurityConfig {

    /** Tokenni tekshiruvchi servis (filtrga beriladi) */
    private final JwtService jwtService;

    /** Token yo'q yoki noto'g'ri bo'lganda 401 qaytaruvchi */
    private final RestAuthenticationEntryPoint authenticationEntryPoint;

    /** Ruxsat yo'q bo'lganda 403 qaytaruvchi */
    private final RestAccessDeniedHandler accessDeniedHandler;

    /** Frontend ruxsat etilgan manzillar (application.yaml: app.cors.allowed-origins) */
    @Value("${app.cors.allowed-origins}")
    private String[] allowedOrigins;

    /** Asosiy xavfsizlik qoidalari zanjiri */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                // REST API + JWT: cookie yo'q, shuning uchun CSRF kerak emas
                .csrf(csrf -> csrf.disable())
                // CORS qoidalarini quyidagi corsConfigurationSource bean'idan oladi
                .cors(Customizer.withDefaults())
                // Server sessiya saqlamaydi
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // 401 va 403 xatolarini yagona JSON formatida qaytaradi
                .exceptionHandling(e -> e
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .authorizeHttpRequests(auth -> auth
                        // Login va tokenni yangilash hammaga ochiq
                        .requestMatchers("/api/v1/auth/login", "/api/v1/auth/refresh").permitAll()
                        // Swagger hujjatlari ochiq
                        .requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll()
                        // Sog'liq tekshiruvi ochiq
                        .requestMatchers("/actuator/health").permitAll()
                        // Qolgan hamma narsa uchun kirgan foydalanuvchi kerak
                        .anyRequest().authenticated())
                // JWT filtrini standart login filtridan oldin ishga tushiramiz
                .addFilterBefore(new JwtAuthenticationFilter(jwtService), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /** Parollarni BCrypt bilan shifrlash va tekshirish */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Login paytida telefon va parolni tekshiruvchi menejer */
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration configuration) throws Exception {
        return configuration.getAuthenticationManager();
    }

    /** Frontend domenlaridan so'rovlarga ruxsat beruvchi CORS qoidalari */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList(allowedOrigins));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Content-Disposition"));
        configuration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}