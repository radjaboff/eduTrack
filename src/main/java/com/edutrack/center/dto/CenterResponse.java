package com.edutrack.center.dto;

import com.edutrack.center.domain.Center;
import com.edutrack.center.domain.CenterStatus;

import java.time.Instant;

/**
 * Markaz haqida javob.
 *
 * @param id        markaz id'si
 * @param name      nomi
 * @param address   manzili
 * @param phone     telefoni
 * @param logoUrl   logo manzili
 * @param status    holati
 * @param createdAt yaratilgan vaqt
 */
public record CenterResponse(Long id, String name, String address, String phone,
                             String logoUrl, CenterStatus status, Instant createdAt) {

    /** Entity'dan javob obyektini yaratadi */
    public static CenterResponse from(Center center) {
        return new CenterResponse(center.getId(), center.getName(), center.getAddress(),
                center.getPhone(), center.getLogoUrl(), center.getStatus(), center.getCreatedAt());
    }
}