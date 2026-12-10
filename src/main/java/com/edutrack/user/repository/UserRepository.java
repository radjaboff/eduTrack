package com.edutrack.user.repository;

import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

/** Foydalanuvchilar bilan bazada ishlash; JpaSpecificationExecutor dinamik filtr uchun. */
public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    /** Telefon bo'yicha o'chirilmagan foydalanuvchini markazi bilan birga topadi */
    @EntityGraph(attributePaths = "center")
    Optional<User> findByPhoneAndDeletedFalse(String phone);

    /** Berilgan rolda kamida bitta foydalanuvchi bor-yo'qligini tekshiradi */
    boolean existsByRole(Role role);

    /** Telefon raqami o'chirilmagan foydalanuvchilar orasida band yoki yo'qligini tekshiradi */
    boolean existsByPhoneAndDeletedFalse(String phone);

    /** Telefon raqami o'zidan boshqa o'chirilmagan foydalanuvchida band yoki yo'qligini tekshiradi */
    boolean existsByPhoneAndDeletedFalseAndIdNot(String phone, Long id);

    /** Foydalanuvchini FAQAT berilgan markaz ichidan topadi (boshqa markaz yozuvi topilmaydi) */
    Optional<User> findByIdAndCenter_IdAndDeletedFalse(Long id, Long centerId);

    /** Markazdagi berilgan roldagi o'chirilmagan foydalanuvchilar soni */
    long countByCenter_IdAndRoleAndDeletedFalse(Long centerId, Role role);

    /** Barcha o'chirilmagan foydalanuvchilar soni */
    long countByDeletedFalse();
}