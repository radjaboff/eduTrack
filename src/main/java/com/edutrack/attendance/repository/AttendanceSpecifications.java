package com.edutrack.attendance.repository;

import com.edutrack.attendance.domain.Attendance;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;

/** Davomat yozuvlarini dinamik filtrlash qoidalari. */
public final class AttendanceSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private AttendanceSpecifications() {
    }

    /** Faqat berilgan markaz yozuvlari (tenant chegarasi) */
    public static Specification<Attendance> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("centerId"), centerId);
    }

    /** Berilgan o'quvchining yozuvlari */
    public static Specification<Attendance> forStudent(Long studentId) {
        return (root, query, cb) -> cb.equal(root.get("student").get("id"), studentId);
    }

    /** Berilgan guruh darslaridagi yozuvlar */
    public static Specification<Attendance> inGroup(Long groupId) {
        return (root, query, cb) -> cb.equal(root.get("lesson").get("group").get("id"), groupId);
    }

    /** Dars sanasi berilgan sanadan boshlab (shu sana ham kiradi) */
    public static Specification<Attendance> lessonDateFrom(LocalDate from) {
        return (root, query, cb) -> cb.greaterThanOrEqualTo(root.get("lesson").<LocalDate>get("lessonDate"), from);
    }

    /** Dars sanasi berilgan sanagacha (shu sana ham kiradi) */
    public static Specification<Attendance> lessonDateTo(LocalDate to) {
        return (root, query, cb) -> cb.lessThanOrEqualTo(root.get("lesson").<LocalDate>get("lessonDate"), to);
    }

    /** Faqat berilgan o'qituvchi dars bergan guruhlardagi yozuvlar */
    public static Specification<Attendance> taughtBy(Long teacherId) {
        return (root, query, cb) -> cb.equal(root.get("lesson").get("group").get("teacher").get("id"), teacherId);
    }
}