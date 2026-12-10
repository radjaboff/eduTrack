package com.edutrack.enrollment.dto;

import jakarta.validation.constraints.NotNull;

/**
 * O'quvchini boshqa guruhga ko'chirish so'rovi.
 *
 * @param targetGroupId yangi guruh id'si
 */
public record TransferRequest(
        @NotNull(message = "Yangi guruh kiritilishi shart")
        Long targetGroupId
) {
}