package com.edutrack.assignment.dto;

import com.edutrack.assignment.domain.Assignment;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Vazifa haqida javob.
 *
 * @param id             id
 * @param groupId        guruh id'si
 * @param title          sarlavha
 * @param description    tavsif
 * @param deadline       muddat
 * @param deadlinePassed muddat o'tganmi
 * @param maxScore       eng yuqori ball
 * @param weight         vazn
 * @param createdAt      yaratilgan vaqt
 */
public record AssignmentResponse(Long id, Long groupId, String title, String description, Instant deadline,
                                 boolean deadlinePassed, BigDecimal maxScore, BigDecimal weight, Instant createdAt) {

    /** Entity'dan javob obyektini yaratadi */
    public static AssignmentResponse from(Assignment assignment) {
        return new AssignmentResponse(assignment.getId(), assignment.getGroup().getId(), assignment.getTitle(),
                assignment.getDescription(), assignment.getDeadline(), Instant.now().isAfter(assignment.getDeadline()),
                assignment.getMaxScore(), assignment.getWeight(), assignment.getCreatedAt());
    }
}