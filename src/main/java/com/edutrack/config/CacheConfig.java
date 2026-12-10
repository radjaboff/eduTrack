package com.edutrack.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;

/** Kesh sozlamasi (Caffeine): markaz modullari xotirada saqlanadi. */
@Configuration
@EnableCaching // @Cacheable va @CacheEvict annotatsiyalarini yoqadi
public class CacheConfig {

    /** Kesh menejeri: "centerFeatures" keshi, yozuv 10 daqiqadan keyin o'zi eskiradi */
    @Bean
    public CacheManager cacheManager() {
        CaffeineCacheManager manager = new CaffeineCacheManager("centerFeatures");
        manager.setCaffeine(Caffeine.newBuilder()
                .expireAfterWrite(Duration.ofMinutes(10))
                .maximumSize(1000));
        return manager;
    }
}