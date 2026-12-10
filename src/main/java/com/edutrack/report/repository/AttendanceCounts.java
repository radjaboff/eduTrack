package com.edutrack.report.repository;

/**
 * Davomat holatlari bo'yicha sonlar.
 *
 * @param present "bor" belgilangan darslar soni
 * @param late    "kech qoldi" belgilangan darslar soni
 * @param absent  "yo'q" belgilangan darslar soni
 */
public record AttendanceCounts(long present, long late, long absent) {

    /** Bo'sh (nol) natija */
    public static final AttendanceCounts EMPTY = new AttendanceCounts(0, 0, 0);

    /** Belgilangan darslarning umumiy soni */
    public long total() {
        return present + late + absent;
    }

    /** Ikki natijani qo'shadi */
    public AttendanceCounts plus(AttendanceCounts other) {
        return new AttendanceCounts(present + other.present, late + other.late, absent + other.absent);
    }
}