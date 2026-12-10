package com.edutrack.center.repository;

import com.edutrack.center.domain.CenterSettings;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/** Markaz sozlamalari bilan bazada ishlash. */
public interface CenterSettingsRepository extends JpaRepository<CenterSettings, Long> {

    /** Markaz id'si bo'yicha sozlamani topadi */
    Optional<CenterSettings> findByCenterId(Long centerId);
}