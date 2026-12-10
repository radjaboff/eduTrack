package com.edutrack.attendance.repository;

import com.edutrack.attendance.domain.Attendance;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

/** Davomat yozuvlari bilan bazada ishlash. */
public interface AttendanceRepository extends JpaRepository<Attendance, Long>, JpaSpecificationExecutor<Attendance> {

    /** Darsning barcha davomat yozuvlarini o'quvchisi bilan birga yuklaydi */
    @Query("select a from Attendance a join fetch a.student where a.lesson.id = :lessonId")
    List<Attendance> findByLessonWithStudent(@Param("lessonId") Long lessonId);

    /** Bir nechta darsning barcha davomat yozuvlarini bitta so'rovda yuklaydi (matrix uchun) */
    @Query("select a from Attendance a join fetch a.student join fetch a.lesson where a.lesson.id in :lessonIds")
    List<Attendance> findByLessonIdsWithStudent(@Param("lessonIds") Collection<Long> lessonIds);

    /** Filtr bo'yicha yozuvlarni dars va guruhi bilan birga bitta so'rovda yuklaydi (N+1 oldini olish) */
    @Override
    @EntityGraph(attributePaths = {"lesson", "lesson.group"})
    List<Attendance> findAll(Specification<Attendance> spec, Sort sort);
}