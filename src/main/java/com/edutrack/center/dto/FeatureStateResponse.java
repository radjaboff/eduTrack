package com.edutrack.center.dto;

import com.edutrack.center.domain.Feature;

/**
 * Bitta modulning holati.
 *
 * @param feature modul nomi
 * @param enabled yoqilganmi
 */
public record FeatureStateResponse(Feature feature, boolean enabled) {
}