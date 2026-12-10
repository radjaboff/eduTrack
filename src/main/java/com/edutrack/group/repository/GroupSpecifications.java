package com.edutrack.group.repository;

import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.StudyGroup;
import org.springframework.data.jpa.domain.Specification;

/** Guruhlarni dinamik filtrlash qoidalari. */
public final class GroupSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private GroupSpecifications() {
    }

    /** Faqat berilgan markaz guruhlari (tenant chegarasi) */
    public static Specification<StudyGroup> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Berilgan kurs bo'yicha guruhlar */
    public static Specification<StudyGroup> hasCourse(Long courseId) {
        return (root, query, cb) -> cb.equal(root.get("course").get("id"), courseId);
    }

    /** Berilgan o'qituvchining guruhlari */
    public static Specification<StudyGroup> hasTeacher(Long teacherId) {
        return (root, query, cb) -> cb.equal(root.get("teacher").get("id"), teacherId);
    }

    /** Berilgan holatdagi guruhlar */
    public static Specification<StudyGroup> hasStatus(GroupStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}
