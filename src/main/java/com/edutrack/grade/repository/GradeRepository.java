package com.edutrack.grade.repository;

import com.edutrack.grade.domain.Grade;
import com.edutrack.grade.domain.GradeKind;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** Baholar bilan bazada ishlash. */
public interface GradeRepository extends JpaRepository<Grade, Long>, JpaSpecificationExecutor<Grade> {

    /** Topshirishga qo'yilgan baho (bo'lsa) */
    Optional<Grade> findBySubmission_Id(Long submissionId);

    /** Guruhdagi berilgan nomdagi imtihon baholari o'quvchisi bilan birga */
    @Query("select g from Grade g join fetch g.student "
            + "where g.group.id = :groupId and g.kind = :kind and g.title = :title")
    List<Grade> findByGroupAndKindAndTitle(@Param("groupId") Long groupId,
                                           @Param("kind") GradeKind kind,
                                           @Param("title") String title);

    /** Filtr bo'yicha baholarni guruhi va o'quvchisi bilan birga bitta so'rovda yuklaydi (N+1 oldini olish) */
    @Override
    @EntityGraph(attributePaths = {"group", "student"})
    List<Grade> findAll(Specification<Grade> spec, Sort sort);
}