package com.edutrack.grade.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * O'quvchining baholar hisoboti.
 *
 * @param student        o'quvchi (id va to'liq ism)
 * @param averagePercent vaznli o'rtacha baho (foizda)
 * @param gradesCount    baholar soni
 * @param grades         baholar (yangisi birinchi)
 */
public record StudentGradesResponse(StudentRef student, BigDecimal averagePercent, int gradesCount,
                                    List<GradeResponse> grades) {

    /** O'quvchining qisqa ma'lumoti. */
    public record StudentRef(Long id, String fullName) {
    }
}