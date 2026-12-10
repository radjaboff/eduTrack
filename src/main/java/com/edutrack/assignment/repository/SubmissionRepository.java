package com.edutrack.assignment.repository;

import com.edutrack.assignment.domain.Submission;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Topshirishlar bilan bazada ishlash. */
public interface SubmissionRepository extends JpaRepository<Submission, Long> {

    /** Topshirishni FAQAT berilgan markaz ichidan; vazifa, guruh, o'qituvchi va o'quvchi bilan birga */
    @EntityGraph(attributePaths = {"assignment", "assignment.group", "assignment.group.teacher", "student"})
    Optional<Submission> findByIdAndCenterId(Long id, Long centerId);

    /** O'quvchining shu vazifaga topshirishi (o'quvchisi bilan) */
    @EntityGraph(attributePaths = "student")
    Optional<Submission> findByAssignment_IdAndStudent_Id(Long assignmentId, Long studentId);

    /** Vazifaning barcha topshirishlari (sahifalangan, o'quvchisi bilan) */
    @EntityGraph(attributePaths = "student")
    Page<Submission> findByAssignment_IdAndCenterId(Long assignmentId, Long centerId, Pageable pageable);

    /** O'quvchining berilgan vazifalar bo'yicha topshirishlari */
    List<Submission> findByStudent_IdAndAssignment_IdIn(Long studentId, Collection<Long> assignmentIds);


    /** Berilgan guruhlardagi tekshirilmagan (baholanmagan) topshirishlar soni */
    @Query("select count(s) from Submission s "
            + "where s.centerId = :centerId and s.graded = false and s.assignment.group.id in :groupIds")
    long countUngradedInGroups(@Param("groupIds") Collection<Long> groupIds, @Param("centerId") Long centerId);
}