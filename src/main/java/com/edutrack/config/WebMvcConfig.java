package com.edutrack.config;

import com.edutrack.center.feature.FeatureInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Web qatlami sozlamalari: interceptor'larni ro'yxatdan o'tkazadi. */
@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

    /** Modul yoqilganini tekshiruvchi interceptor */
    private final FeatureInterceptor featureInterceptor;

    /** Interceptor'ni barcha /api/** manzillariga ulaydi */
    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(featureInterceptor).addPathPatterns("/api/**");
    }
}