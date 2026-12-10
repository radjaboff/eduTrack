package com.edutrack.user.repository;

import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.domain.UserStatus;
import jakarta.persistence.criteria.Expression;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;

/** Foydalanuvchilarni dinamik filtrlash qoidalari. */
public final class UserSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private UserSpecifications() {
    }

    /** Faqat berilgan markazdagi foydalanuvchilar (tenant chegarasi) */
    public static Specification<User> inCenter(Long centerId) {
        return (root, query, cb) -> cb.equal(root.get("center").get("id"), centerId);
    }

    /** Faqat o'chirilmagan foydalanuvchilar */
    public static Specification<User> notDeleted() {
        return (root, query, cb) -> cb.isFalse(root.<Boolean>get("deleted"));
    }

    /** Berilgan roldagi foydalanuvchilar */
    public static Specification<User> hasRole(Role role) {
        return (root, query, cb) -> cb.equal(root.get("role"), role);
    }

    /** Berilgan holatdagi foydalanuvchilar */
    public static Specification<User> hasStatus(UserStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }

    /** Ism, familiya (to'liq ism) yoki telefon ichida matn borlar (katta-kichik harfga e'tiborsiz) */
    public static Specification<User> matchesSearch(String search) {
        // Qidiruv andozasi: matn ikki tomondan % bilan o'raladi
        String pattern = "%" + search.toLowerCase(Locale.ROOT) + "%";
        return (root, query, cb) -> {
            // "ism familiya" ko'rinishidagi to'liq ism ifodasi
            Expression<String> fullName = cb.lower(
                    cb.concat(cb.concat(root.<String>get("firstName"), " "), root.<String>get("lastName")));
            return cb.or(cb.like(fullName, pattern), cb.like(root.<String>get("phone"), pattern));
        };
    }
}