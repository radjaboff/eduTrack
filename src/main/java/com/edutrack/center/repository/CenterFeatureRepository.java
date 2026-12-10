package com.edutrack.center.repository;

import com.edutrack.center.domain.CenterFeature;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/** Markaz modullari bilan bazada ishlash. */
public interface CenterFeatureRepository extends JpaRepository<CenterFeature, Long> {

    /** Markazning barcha modul yozuvlarini qaytaradi */
    List<CenterFeature> findByCenterId(Long centerId);
}