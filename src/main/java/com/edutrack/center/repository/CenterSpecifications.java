package com.edutrack.center.repository;

import com.edutrack.center.domain.Center;
import com.edutrack.center.domain.CenterStatus;
import org.springframework.data.jpa.domain.Specification;

/** Markazlarni dinamik filtrlash uchun qoidalar (qidiruv va holat). */
public final class CenterSpecifications {

    /** Util sinf, obyekt yaratilmaydi */
    private CenterSpecifications() {
    }

    /** Nomida berilgan matn bor markazlar (katta-kichik harfga e'tiborsiz) */
    public static Specification<Center> nameContains(String search) {
        return (root, query, cb) -> cb.like(cb.lower(root.get("name")), "%" + search.toLowerCase() + "%");
    }

    /** Berilgan holatdagi markazlar */
    public static Specification<Center> hasStatus(CenterStatus status) {
        return (root, query, cb) -> cb.equal(root.get("status"), status);
    }
}