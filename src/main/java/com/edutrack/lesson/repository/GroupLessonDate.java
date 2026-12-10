package com.edutrack.lesson.repository;

import java.time.LocalDate;

/** Guruh va uning bitta dars sanasi (so'rov natijasi uchun proyeksiya). */
public interface GroupLessonDate {

    /** Guruh id'si */
    Long getGroupId();

    /** Dars sanasi */
    LocalDate getLessonDate();
}