package com.edutrack.lesson.repository;

import com.edutrack.lesson.domain.Lesson;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

/** Darslarni dinamik filtrlash qoidalari. */
public final class LessonSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private LessonSpecifications() {
    }

    /** Faqat berilgan markaz darslari (tenant chegarasi) */
    public static Specification<Lesson> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Berilgan guruhning darslari */
    public static Specification<Lesson> inGroup(Long groupId) {
        return (root, query, cb) -> cb.equal(root.get("group").get("id"), groupId);
    }

    /** Berilgan sanadan boshlab (shu sana ham kiradi) */
    public static Specification<Lesson> dateFrom(LocalDate from) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.<LocalDate>get("lessonDate"), from);
    }

    /** Berilgan sanagacha (shu sana ham kiradi) */
    public static Specification<Lesson> dateTo(LocalDate to) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.<LocalDate>get("lessonDate"), to);
    }
}