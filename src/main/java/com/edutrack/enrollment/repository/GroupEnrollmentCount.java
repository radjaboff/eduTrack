package com.edutrack.enrollment.repository;

/** Guruh bo'yicha faol yozilganlar soni (so'rov natijasi uchun proyeksiya). */
public interface GroupEnrollmentCount {

    /** Guruh id'si */
    Long getGroupId();

    /** Faol yozilganlar soni */
    Long getTotal();
}