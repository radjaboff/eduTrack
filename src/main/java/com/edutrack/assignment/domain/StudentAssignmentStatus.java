package com.edutrack.assignment.domain;

/** Vazifaning o'quvchi nuqtai nazaridan holati. */
public enum StudentAssignmentStatus {
    /** Hali topshirilmagan */
    PENDING,
    /** Topshirilgan, baholanmagan */
    SUBMITTED,
    /** Baholangan */
    GRADED
}