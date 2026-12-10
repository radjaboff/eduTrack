package com.edutrack.enrollment.dto;

import jakarta.validation.constraints.NotNull;

/**
 * O'quvchini guruhga yozish so'rovi.
 *
 * @param studentId o'quvchi id'si
 * @param groupId   guruh id'si
 */
public record EnrollmentRequest(
        @NotNull(message = "O'quvchi kiritilishi shart")
        Long studentId,

        @NotNull(message = "Guruh kiritilishi shart")
        Long groupId
) {
}