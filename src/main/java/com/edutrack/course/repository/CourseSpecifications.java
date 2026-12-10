package com.edutrack.course.repository;

import com.edutrack.course.domain.Course;
import com.edutrack.course.domain.CourseStatus;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

/** Kurslarni dinamik filtrlash qoidalari. */
public final class CourseSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private CourseSpecifications() {
    }

    /** Faqat berilgan markaz kurslari (tenant chegarasi) */
    public static Specification<Course> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Nomida matn bor kurslar (katta-kichik harfga e'tiborsiz) */
    public static Specification<Course> nameContains(String search) {
        String pattern = "%" + search.toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> cb.like(cb.lower(root.<String>get("name")), pattern);
    }

    /** Berilgan holatdagi kurslar */
    public static Specification<Course> hasStatus(CourseStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}