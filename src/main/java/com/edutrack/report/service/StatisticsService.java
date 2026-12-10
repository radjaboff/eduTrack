package com.edutrack.report.service;

import com.edutrack.attendance.service.AttendanceCalculator;
import com.edutrack.center.service.CenterSettingsService;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.grade.service.GradeCalculator;
import com.edutrack.report.repository.AttendanceCounts;
import com.edutrack.report.repository.GradeRow;
import com.edutrack.report.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Davomat va baho ko'rsatkichlarini hisoblash: SQL sonlarini mavjud hisoblagichlar bilan foizga aylantiradi. */
@Service
@RequiredArgsConstructor
public class StatisticsService {

    /** Hisobot ma'lumotlarini o'qiydigan repository */
    private final ReportRepository reportRepository;

    /** Davomat foizi hisoblagichi (Strategy) */
    private final AttendanceCalculator attendanceCalculator;

    /** O'rtacha baho hisoblagichi (Strategy) */
    private final GradeCalculator gradeCalculator;

    /** Markaz sozlamalari servisi ("kech qoldi" vazni uchun) */
    private final CenterSettingsService centerSettingsService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Markazning "kech qoldi" vazni */
    @Transactional(readOnly = true)
    public BigDecimal lateWeight() {
        return centerSettingsService.get(tenantScope.requireCenterId()).lateWeight();
    }

    /** Berilgan vazn bilan davomat foizini hisoblaydi */
    public BigDecimal attendancePercent(AttendanceCounts counts, BigDecimal lateWeight) {
        return attendanceCalculator.percent(counts.present(), counts.late(), counts.absent(), lateWeight);
    }

    /** Markaz vazni bilan davomat foizini hisoblaydi (bitta marta kerak bo'lganda qulay) */
    @Transactional(readOnly = true)
    public BigDecimal attendancePercent(AttendanceCounts counts) {
        return attendancePercent(counts, lateWeight());
    }

    /** O'quvchilarning davomat foizi (barcha guruhlar, butun davr): o'quvchi id'si -> foiz */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> attendancePercentByStudent(Collection<Long> studentIds) {
        BigDecimal weight = lateWeight();
        Map<Long, BigDecimal> result = new HashMap<>();
        reportRepository.attendanceByStudent(tenantScope.requireCenterId(), studentIds)
                .forEach((id, counts) -> result.put(id, attendancePercent(counts, weight)));
        return result;
    }

    /** O'quvchilarning vaznli o'rtacha bahosi (barcha guruhlar): o'quvchi id'si -> foiz */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> gradeAverageByStudent(Collection<Long> studentIds) {
        List<GradeRow> rows = reportRepository.gradeRowsByStudents(tenantScope.requireCenterId(), studentIds);
        return averagesByStudent(rows);
    }

    /** Bitta guruhdagi o'quvchilarning davomat sonlari: o'quvchi id'si -> sonlar */
    @Transactional(readOnly = true)
    public Map<Long, AttendanceCounts> attendanceCountsInGroup(Long groupId) {
        return reportRepository.attendanceByStudentInGroup(tenantScope.requireCenterId(), groupId);
    }

    /** Bitta guruhdagi (faol) o'quvchilarning o'rtacha bahosi: o'quvchi id'si -> foiz */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> gradeAverageByStudentInGroup(Long groupId) {
        return averagesByStudent(
                reportRepository.gradeRowsByGroupsActiveOnly(tenantScope.requireCenterId(), List.of(groupId)));
    }

    /** Guruhlarning davomat foizi (faqat faol o'quvchilar): guruh id'si -> foiz */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> groupAttendancePercent(Collection<Long> groupIds) {
        BigDecimal weight = lateWeight();
        Map<Long, BigDecimal> result = new HashMap<>();
        reportRepository.attendanceByGroupActiveOnly(tenantScope.requireCenterId(), groupIds)
                .forEach((id, counts) -> result.put(id, attendancePercent(counts, weight)));
        return result;
    }

    /** Guruhlarning o'rtacha bahosi (o'quvchi o'rtachalarining o'rtachasi, faqat faol o'quvchilar): guruh id'si -> foiz */
    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> groupGradeAverage(Collection<Long> groupIds) {
        List<GradeRow> rows = reportRepository.gradeRowsByGroupsActiveOnly(tenantScope.requireCenterId(), groupIds);
        Map<Long, List<GradeRow>> byGroup = rows.stream().collect(Collectors.groupingBy(GradeRow::groupId));
        Map<Long, BigDecimal> result = new HashMap<>();
        byGroup.forEach((groupId, groupRows) -> result.put(groupId, mean(averagesByStudent(groupRows).values())));
        return result;
    }

    /** Sonlar ro'yxatining o'rtachasi (2 xona aniqlikda); bo'sh bo'lsa 0.00 */
    public BigDecimal mean(Collection<BigDecimal> values) {
        if (values.isEmpty()) {
            return BigDecimal.ZERO.setScale(2);
        }
        BigDecimal sum = values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return sum.divide(BigDecimal.valueOf(values.size()), 2, RoundingMode.HALF_UP);
    }

    /** Baho qatorlarini o'quvchi bo'yicha guruhlab, har biri uchun vaznli o'rtachani hisoblaydi */
    private Map<Long, BigDecimal> averagesByStudent(List<GradeRow> rows) {
        Map<Long, List<GradeCalculator.GradePoint>> points = rows.stream().collect(Collectors.groupingBy(
                GradeRow::studentId,
                Collectors.mapping(r -> new GradeCalculator.GradePoint(r.score(), r.maxScore(), r.weight()),
                        Collectors.toList())));
        Map<Long, BigDecimal> result = new HashMap<>();
        points.forEach((studentId, list) -> result.put(studentId, gradeCalculator.averagePercent(list)));
        return result;
    }
}