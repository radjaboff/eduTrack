package com.edutrack.center.domain;

/** Markazda o'quvchi to'lovi qanday hisoblanishi. */
public enum PaymentModel {
    /** Har oy belgilangan summa */
    MONTHLY,
    /** Har o'tilgan dars uchun alohida */
    PER_LESSON,
    /** Butun kurs uchun bir martalik */
    PER_COURSE
}