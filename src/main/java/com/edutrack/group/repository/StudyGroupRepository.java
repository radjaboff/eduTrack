package com.edutrack.group.repository;

import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.StudyGroup;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Guruhlar bilan bazada ishlash. */
public interface StudyGroupRepository extends JpaRepository<StudyGroup, Long>, JpaSpecificationExecutor<StudyGroup> {

    /** Ro'yxatni kurs va o'qituvchi bilan birga bitta so'rovda yuklaydi (N+1 oldini olish) */
    @Override
    @EntityGraph(attributePaths = {"course", "teacher"})
    Page<StudyGroup> findAll(Specification<StudyGroup> spec, Pageable pageable);

    /** Guruhni FAQAT berilgan markaz ichidan, kurs va o'qituvchisi bilan birga topadi */
    @EntityGraph(attributePaths = {"course", "teacher"})
    Optional<StudyGroup> findByIdAndCenterId(Long id, Long centerId);

    /**
     * Guruh qatorini qulflab oladi (PESSIMISTIC_WRITE): shu tranzaksiya tugaguncha boshqa tranzaksiya
     * xuddi shu guruhni qulflay olmaydi, kutib turadi. Sig'im tekshiruvi poyga holatidan shu bilan himoyalanadi.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from StudyGroup g where g.id = :id and g.centerId = :centerId")
    Optional<StudyGroup> findByIdAndCenterIdForUpdate(@Param("id") Long id, @Param("centerId") Long centerId);


    /** Berilgan id'lardagi guruhlarni FAQAT shu markaz ichidan, kursi bilan birga bitta so'rovda yuklaydi */
    @EntityGraph(attributePaths = "course")
    List<StudyGroup> findByCenterIdAndIdIn(Long centerId, Collection<Long> ids);

    /** Markazning berilgan holatdagi guruhlari */
    List<StudyGroup> findByCenterIdAndStatus(Long centerId, GroupStatus status);

    /** O'qituvchining berilgan holatdagi guruhlari */
    List<StudyGroup> findByCenterIdAndTeacher_IdAndStatus(Long centerId, Long teacherId, GroupStatus status);
}