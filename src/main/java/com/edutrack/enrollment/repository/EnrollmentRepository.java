package com.edutrack.enrollment.repository;

import com.edutrack.enrollment.domain.Enrollment;
import com.edutrack.enrollment.domain.EnrollmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/** Yozilishlar bilan bazada ishlash. */
public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {

    /** Yozilishni FAQAT berilgan markaz ichidan topadi */
    Optional<Enrollment> findByIdAndCenterId(Long id, Long centerId);

    /** O'quvchi shu guruhda berilgan holatda yozilganmi */
    boolean existsByGroup_IdAndStudent_IdAndStatus(Long groupId, Long studentId, EnrollmentStatus status);

    /** Guruhdagi berilgan holatdagi yozilishlar soni */
    long countByGroup_IdAndStatus(Long groupId, EnrollmentStatus status);

    /** Bir nechta guruh uchun yozilganlar sonini bitta so'rovda hisoblaydi */
    @Query("select e.group.id as groupId, count(e) as total from Enrollment e "
            + "where e.group.id in :groupIds and e.status = :status group by e.group.id")
    List<GroupEnrollmentCount> countByGroupIds(@Param("groupIds") Collection<Long> groupIds,
                                               @Param("status") EnrollmentStatus status);

    /** Guruhning berilgan holatdagi yozilishlari o'quvchisi bilan birga, familiya bo'yicha tartiblangan */
    @Query("select e from Enrollment e join fetch e.student s "
            + "where e.group.id = :groupId and e.centerId = :centerId and e.status = :status "
            + "order by s.lastName, s.firstName")
    List<Enrollment> findByGroupWithStudent(@Param("groupId") Long groupId,
                                            @Param("centerId") Long centerId,
                                            @Param("status") EnrollmentStatus status);




    /** O'quvchi shu guruhga hech bo'lmaganda bir marta yozilganmi (har qanday holatda) */
    boolean existsByGroup_IdAndStudent_Id(Long groupId, Long studentId);

    /** Bitta o'quvchining guruhlar bo'yicha yozilish davrlari */
    @Query("select e.student.id as studentId, e.group.id as groupId, min(e.createdAt) as firstEnrolledAt, "
            + "max(e.leftAt) as lastLeftAt, sum(case when e.status = :active then 1 else 0 end) as activeCount "
            + "from Enrollment e where e.centerId = :centerId and e.student.id = :studentId "
            + "group by e.student.id, e.group.id")
    List<EnrollmentSpan> findSpansByStudent(@Param("centerId") Long centerId,
                                            @Param("studentId") Long studentId,
                                            @Param("active") EnrollmentStatus active);

    /** Markazdagi barcha o'quvchi-guruh yozilish davrlari */
    @Query("select e.student.id as studentId, e.group.id as groupId, min(e.createdAt) as firstEnrolledAt, "
            + "max(e.leftAt) as lastLeftAt, sum(case when e.status = :active then 1 else 0 end) as activeCount "
            + "from Enrollment e where e.centerId = :centerId "
            + "group by e.student.id, e.group.id")
    List<EnrollmentSpan> findSpansByCenter(@Param("centerId") Long centerId,
                                           @Param("active") EnrollmentStatus active);

    /** Markazning bitta guruhidagi barcha o'quvchilar yozilish davrlari */
    @Query("select e.student.id as studentId, e.group.id as groupId, min(e.createdAt) as firstEnrolledAt, "
            + "max(e.leftAt) as lastLeftAt, sum(case when e.status = :active then 1 else 0 end) as activeCount "
            + "from Enrollment e where e.centerId = :centerId and e.group.id = :groupId "
            + "group by e.student.id, e.group.id")
    List<EnrollmentSpan> findSpansByCenterAndGroup(@Param("centerId") Long centerId,
                                                   @Param("groupId") Long groupId,
                                                   @Param("active") EnrollmentStatus active);

    /** O'quvchining faol yozilishlari guruhi, kursi va o'qituvchisi bilan birga, guruh nomi bo'yicha tartiblangan */
    @Query("select e from Enrollment e join fetch e.group g join fetch g.course join fetch g.teacher "
            + "where e.student.id = :studentId and e.centerId = :centerId and e.status = :status order by g.name")
    List<Enrollment> findByStudentWithGroup(@Param("studentId") Long studentId,
                                            @Param("centerId") Long centerId,
                                            @Param("status") EnrollmentStatus status);

    /** O'quvchi yozilgan guruhlar id'lari (berilgan holatda) */
    @Query("select e.group.id from Enrollment e "
            + "where e.student.id = :studentId and e.centerId = :centerId and e.status = :status")
    List<Long> findGroupIdsByStudent(@Param("studentId") Long studentId,
                                     @Param("centerId") Long centerId,
                                     @Param("status") EnrollmentStatus status);


    /** Berilgan guruhlardagi faol o'quvchilar soni (takrorlanmagan) */
    @Query("select count(distinct e.student.id) from Enrollment e "
            + "where e.group.id in :groupIds and e.centerId = :centerId and e.status = :status")
    long countDistinctStudents(@Param("groupIds") Collection<Long> groupIds,
                               @Param("centerId") Long centerId,
                               @Param("status") EnrollmentStatus status);
}