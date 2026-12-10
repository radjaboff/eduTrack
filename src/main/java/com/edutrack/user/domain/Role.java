package com.edutrack.user.domain;

/** Tizimdagi rollar. */
public enum Role {
    /** Platforma egasi: barcha markazlarni boshqaradi */
    SUPER_ADMIN,
    /** Markaz administratori */
    ADMIN,
    /** O'qituvchi */
    TEACHER,
    /** O'quvchi */
    STUDENT,
    /** Ota-ona (faqat o'qish) */
    PARENT
}