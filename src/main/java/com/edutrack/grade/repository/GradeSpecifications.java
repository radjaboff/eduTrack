package com.edutrack.grade.repository;

import com.edutrack.grade.domain.Grade;
import org.springframework.data.jpa.domain.Specification;

/** Baholarni dinamik filtrlash qoidalari. */
public final class GradeSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private GradeSpecifications() {
    }

    /** Faqat berilgan markaz baholari (tenant chegarasi) */
    public static Specification<Grade> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Berilgan o'quvchining baholari */
    public static Specification<Grade> forStudent(Long studentId) {
        return (root, query, cb) -> cb.equal(root.get("student").get("id"), studentId);
    }

    /** Berilgan guruhdagi baholar */
    public static Specification<Grade> inGroup(Long groupId) {
        return (root, query, cb) -> cb.equal(root.get("group").get("id"), groupId);
    }

    /** Faqat berilgan o'qituvchi dars bergan guruhlardagi baholar */
    public static Specification<Grade> taughtBy(Long teacherId) {
        return (root, query, cb) -> cb.equal(root.get("group").get("teacher").get("id"), teacherId);
    }
}