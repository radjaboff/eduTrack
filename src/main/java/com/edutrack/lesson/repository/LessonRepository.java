package com.edutrack.lesson.repository;

import com.edutrack.lesson.domain.Lesson;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Darslar bilan bazada ishlash. */
public interface LessonRepository extends JpaRepository<Lesson, Long>, JpaSpecificationExecutor<Lesson> {

    /** Darsni FAQAT berilgan markaz ichidan, guruhi va o'qituvchisi bilan birga topadi */
    @EntityGraph(attributePaths = {"group", "group.teacher"})
    Optional<Lesson> findByIdAndCenterId(Long id, Long centerId);

    /** Guruhda shu sanada dars bor-yo'qligini tekshiradi */
    boolean existsByGroup_IdAndLessonDate(Long groupId, LocalDate lessonDate);

    /** Guruhning berilgan oraliqdagi mavjud dars sanalari (avtomatik yaratishda takrorlanmaslik uchun) */
    @Query("select l.lessonDate from Lesson l "
            + "where l.group.id = :groupId and l.lessonDate between :from and :to")
    List<LocalDate> findLessonDates(@Param("groupId") Long groupId,
                                    @Param("from") LocalDate from,
                                    @Param("to") LocalDate to);

    /** Bir nechta guruhning berilgan sanagacha (shu sana ham kiradi) bo'lgan dars sanalari */
    @Query("select l.group.id as groupId, l.lessonDate as lessonDate from Lesson l "
            + "where l.group.id in :groupIds and l.lessonDate <= :upTo")
    List<GroupLessonDate> findDatesByGroups(@Param("groupIds") Collection<Long> groupIds,
                                            @Param("upTo") LocalDate upTo);

    /** Guruhning barcha darslari modul va tartib bo'yicha */
    List<Lesson> findByGroup_IdOrderByModuleNumberAscLessonOrderAscLessonDateAsc(Long groupId);

    /** Berilgan moduldagi barcha darslar tartib va sana bo'yicha */
    List<Lesson> findByGroup_IdAndModuleNumberOrderByLessonOrderAscLessonDateAsc(Long groupId, int moduleNumber);

    /** Guruhdagi eng katta modul raqami (bo'sh bo'lsa 0) */
    @Query("select coalesce(max(l.moduleNumber), 0) from Lesson l where l.group.id = :groupId")
    int findMaxModuleNumber(@Param("groupId") Long groupId);

    /** Guruhdagi oxirgi dars sanasi */
    @Query("select max(l.lessonDate) from Lesson l where l.group.id = :groupId")
    Optional<LocalDate> findMaxLessonDate(@Param("groupId") Long groupId);

    /** Berilgan sanadan boshlab guruhdagi barcha band dars sanalari */
    @Query("select l.lessonDate from Lesson l where l.group.id = :groupId and l.lessonDate >= :fromDate")
    List<LocalDate> findLessonDatesFrom(@Param("groupId") Long groupId, @Param("fromDate") LocalDate fromDate);

    /** Berilgan guruhlarning berilgan sanadagi darslari */
    @Query("select l.group.id as groupId, l.id as lessonId from Lesson l "
            + "where l.group.id in :groupIds and l.lessonDate = :date")
    List<GroupLessonRef> findIdsByGroupsOnDate(@Param("groupIds") Collection<Long> groupIds,
                                               @Param("date") LocalDate date);
}