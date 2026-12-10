package com.edutrack.material.repository;

import com.edutrack.material.domain.Material;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

/** Materiallar bilan bazada ishlash. */
public interface MaterialRepository extends JpaRepository<Material, Long> {

    /** Guruh materiallari (sahifalangan), yuklagan o'qituvchisi bilan birga */
    @EntityGraph(attributePaths = "uploadedBy")
    Page<Material> findByGroup_IdAndCenterId(Long groupId, Long centerId, Pageable pageable);

    /** Materialni FAQAT berilgan markaz ichidan, yuklagan va guruhning o'qituvchisi bilan birga topadi */
    @EntityGraph(attributePaths = {"uploadedBy", "group", "group.teacher"})
    Optional<Material> findByIdAndCenterId(Long id, Long centerId);
}