package com.edutrack.enrollment.service;

import java.time.Instant;

/**
 * O'quvchining guruhdagi yozilish davri (boshqa modullar uchun, repository tipini oshkor qilmaydi).
 *
 * @param studentId       o'quvchi id'si
 * @param groupId         guruh id'si
 * @param firstEnrolledAt birinchi yozilgan vaqt
 * @param lastLeftAt      oxirgi chiqqan vaqt (chiqmagan bo'lsa null)
 * @param active          hozir faol yozilganmi
 */
public record EnrollmentSpanView(Long studentId, Long groupId, Instant firstEnrolledAt, Instant lastLeftAt,
                                 boolean active) {
}