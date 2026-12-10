package com.edutrack.user.repository;

import com.edutrack.user.domain.ParentStudent;
import com.edutrack.user.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/** Ota-ona va o'quvchi bog'lanishlari bilan bazada ishlash. */
public interface ParentStudentRepository extends JpaRepository<ParentStudent, Long> {

    /** Shu ota-ona va o'quvchi allaqachon bog'langanmi */
    boolean existsByParent_IdAndStudent_Id(Long parentId, Long studentId);

    /** Bog'lanishni FAQAT berilgan markaz ichidan topadi */
    Optional<ParentStudent> findByParent_IdAndStudent_IdAndCenterId(Long parentId, Long studentId, Long centerId);

    /** O'quvchining (o'chirilmagan) ota-onalari, familiya bo'yicha tartiblangan */
    @Query("select p from ParentStudent ps join ps.parent p "
            + "where ps.student.id = :studentId and ps.centerId = :centerId and p.deleted = false "
            + "order by p.lastName, p.firstName")
    List<User> findParentsOfStudent(@Param("studentId") Long studentId, @Param("centerId") Long centerId);



    /** Ota-onaning (o'chirilmagan) farzandlari, familiya bo'yicha tartiblangan */
    @Query("select s from ParentStudent ps join ps.student s "
            + "where ps.parent.id = :parentId and ps.centerId = :centerId and s.deleted = false "
            + "order by s.lastName, s.firstName")
    List<User> findChildrenOfParent(@Param("parentId") Long parentId, @Param("centerId") Long centerId);
}