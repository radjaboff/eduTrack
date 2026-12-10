package com.edutrack.course.repository;

import com.edutrack.course.domain.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

/** Kurslar bilan bazada ishlash. */
public interface CourseRepository extends JpaRepository<Course, Long>, JpaSpecificationExecutor<Course> {

    /** Kursni FAQAT berilgan markaz ichidan topadi */
    Optional<Course> findByIdAndCenterId(Long id, Long centerId);
}