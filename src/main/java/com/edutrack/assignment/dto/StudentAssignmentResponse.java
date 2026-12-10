package com.edutrack.assignment.dto;

import com.edutrack.assignment.domain.StudentAssignmentStatus;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * O'quvchining vazifasi va uning topshirish holati.
 *
 * @param assignmentId   vazifa id'si
 * @param title          sarlavha
 * @param groupId        guruh id'si
 * @param groupName      guruh nomi
 * @param deadline       muddat
 * @param deadlinePassed muddat o'tganmi
 * @param maxScore       eng yuqori ball
 * @param weight         vazn
 * @param status         holati (PENDING, SUBMITTED yoki GRADED)
 * @param submission     topshirish qisqacha (topshirilmagan bo'lsa null)
 */
public record StudentAssignmentResponse(Long assignmentId, String title, Long groupId, String groupName,
                                        Instant deadline, boolean deadlinePassed, BigDecimal maxScore,
                                        BigDecimal weight, StudentAssignmentStatus status,
                                        SubmissionBrief submission) {

    /** Topshirishning qisqa ma'lumoti. */
    public record SubmissionBrief(Long id, boolean late, boolean graded, Instant submittedAt, BigDecimal score) {
    }
}