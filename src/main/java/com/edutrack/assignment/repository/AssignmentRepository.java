package com.edutrack.assignment.repository;

import com.edutrack.assignment.domain.Assignment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Vazifalar bilan bazada ishlash. */
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {

    /** Vazifani FAQAT berilgan markaz ichidan, guruhi va o'qituvchisi bilan birga topadi */
    @EntityGraph(attributePaths = {"group", "group.teacher"})
    Optional<Assignment> findByIdAndCenterId(Long id, Long centerId);

    /** Guruhning vazifalari (sahifalangan) */
    Page<Assignment> findByGroup_IdAndCenterId(Long groupId, Long centerId, Pageable pageable);

    /** Berilgan guruhlarning barcha vazifalari (guruhi bilan birga) */
    @EntityGraph(attributePaths = "group")
    List<Assignment> findByGroup_IdInAndCenterId(Collection<Long> groupIds, Long centerId);
}