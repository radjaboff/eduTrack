package com.edutrack.common.tenant;

/**
 * Joriy so'rov qaysi markazga tegishli ekanini bir oqim (thread) ichida saqlaydi.
 * Keyingi bosqichda Hibernate filtri shu qiymat bo'yicha ma'lumotni ajratadi.
 */
public final class TenantContext {

    /** Joriy oqimdagi markaz id'si (SUPER_ADMIN uchun null) */
    private static final ThreadLocal<Long> CURRENT_CENTER_ID = new ThreadLocal<>();

    /** Util sinf, obyekt yaratilmaydi */
    private TenantContext() {
    }

    /** Joriy so'rov uchun markaz id'sini o'rnatadi */
    public static void setCenterId(Long centerId) {
        CURRENT_CENTER_ID.set(centerId);
    }

    /** Joriy so'rovning markaz id'sini qaytaradi (yo'q bo'lsa null) */
    public static Long getCenterId() {
        return CURRENT_CENTER_ID.get();
    }

    /** So'rov tugagach qiymatni tozalaydi (oqim qayta ishlatilganda aralashib ketmasligi uchun) */
    public static void clear() {
        CURRENT_CENTER_ID.remove();
    }
}