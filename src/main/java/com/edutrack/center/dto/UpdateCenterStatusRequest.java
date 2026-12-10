package com.edutrack.center.dto;

import com.edutrack.center.domain.CenterStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Markaz holatini o'zgartirish so'rovi.
 *
 * @param status yangi holat (ACTIVE yoki SUSPENDED)
 */
public record UpdateCenterStatusRequest(
        @NotNull(message = "Holat kiritilishi shart")
        CenterStatus status
) {
}