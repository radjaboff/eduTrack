package com.edutrack.lesson.repository;

/** Guruh va uning bitta darsi id'si (so'rov natijasi uchun proyeksiya). */
public interface GroupLessonRef {

    /** Guruh id'si */
    Long getGroupId();

    /** Dars id'si */
    Long getLessonId();
}