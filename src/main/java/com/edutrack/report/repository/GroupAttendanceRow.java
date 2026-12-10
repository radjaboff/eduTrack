package com.edutrack.report.repository;

/**
 * Guruh bo'yicha davomat sonlari.
 *
 * @param groupId   guruh id'si
 * @param groupName guruh nomi
 * @param counts    davomat sonlari
 */
public record GroupAttendanceRow(Long groupId, String groupName, AttendanceCounts counts) {
}