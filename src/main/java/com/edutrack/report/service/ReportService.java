package com.edutrack.report.service;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.time.AppTime;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.report.domain.ReportGroupBy;
import com.edutrack.report.dto.AttendanceReportResponse;
import com.edutrack.report.dto.GroupStatisticsResponse;
import com.edutrack.report.dto.RevenueReportResponse;
import com.edutrack.report.repository.AttendanceCounts;
import com.edutrack.report.repository.GroupAttendanceRow;
import com.edutrack.report.repository.ReportRepository;
import com.edutrack.report.repository.RevenueRow;
import com.edutrack.user.domain.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Hisobotlar: guruh statistikasi, davomat hisoboti va tushum hisoboti. */
@Service
@RequiredArgsConstructor
public class ReportService {

    /** Hisobot oralig'ining eng katta uzunligi (kunlarda) */
    private static final long MAX_RANGE_DAYS = 366;

    /** Guruhlar servisi (guruhni topish va ko'rinish tekshiruvi uchun) */
    private final GroupService groupService;

    /** Yozilishlar bo'yicha faqat o'qish servisi (faol o'quvchilar uchun) */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Davomat va baho ko'rsatkichlarini hisoblovchi servis */
    private final StatisticsService statisticsService;

    /** Hisobot ma'lumotlarini o'qiydigan repository */
    private final ReportRepository reportRepository;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Guruh statistikasi; o'qituvchi faqat o'z guruhini ko'ra oladi (boshqasi 404) */
    @Transactional(readOnly = true)
    public GroupStatisticsResponse groupStatistics(Long groupId, Long restrictToTeacherId) {
        StudyGroup group = groupService.requireVisible(groupId, restrictToTeacherId);
        List<User> students = enrollmentQueryService.findActiveStudents(groupId);
        Map<Long, AttendanceCounts> counts = statisticsService.attendanceCountsInGroup(groupId);
        Map<Long, BigDecimal> grades = statisticsService.gradeAverageByStudentInGroup(groupId);
        BigDecimal weight = statisticsService.lateWeight();
        BigDecimal zero = BigDecimal.ZERO.setScale(2);

        List<GroupStatisticsResponse.StudentStat> stats = students.stream()
                .sorted(Comparator.comparing(User::getLastName).thenComparing(User::getFirstName))
                .map(s -> {
                    AttendanceCounts c = counts.getOrDefault(s.getId(), AttendanceCounts.EMPTY);
                    return new GroupStatisticsResponse.StudentStat(s.getId(), s.getFirstName() + " " + s.getLastName(),
                            statisticsService.attendancePercent(c, weight), grades.getOrDefault(s.getId(), zero),
                            c.total());
                })
                .toList();

        // Guruh darajasi: faqat ro'yxatdagi (faol) o'quvchilar bo'yicha
        AttendanceCounts total = students.stream()
                .map(s -> counts.getOrDefault(s.getId(), AttendanceCounts.EMPTY))
                .reduce(AttendanceCounts.EMPTY, AttendanceCounts::plus);
        BigDecimal averageGrade = statisticsService.mean(students.stream()
                .filter(s -> grades.containsKey(s.getId()))
                .map(s -> grades.get(s.getId()))
                .toList());
        return new GroupStatisticsResponse(new GroupStatisticsResponse.GroupRef(group.getId(), group.getName()),
                students.size(), group.getMaxStudents(), statisticsService.attendancePercent(total, weight),
                averageGrade, stats);
    }

    /** Davomat hisoboti: sana oralig'i va (ixtiyoriy) guruh bo'yicha */
    @Transactional(readOnly = true)
    public AttendanceReportResponse attendanceReport(LocalDate from, LocalDate to, Long groupId) {
        Long centerId = tenantScope.requireCenterId();
        validateRange(from, to);
        if (groupId != null) {
            // Begona markaz guruhi bo'lsa 404 qaytadi
            groupService.requireVisible(groupId, null);
        }
        List<GroupAttendanceRow> rows = reportRepository.attendanceByGroupInRange(centerId, groupId, from, to);
        BigDecimal weight = statisticsService.lateWeight();
        AttendanceCounts total = rows.stream().map(GroupAttendanceRow::counts)
                .reduce(AttendanceCounts.EMPTY, AttendanceCounts::plus);
        List<AttendanceReportResponse.GroupAttendance> groups = rows.stream()
                .map(r -> new AttendanceReportResponse.GroupAttendance(r.groupId(), r.groupName(),
                        r.counts().present(), r.counts().late(), r.counts().absent(),
                        statisticsService.attendancePercent(r.counts(), weight)))
                .toList();
        return new AttendanceReportResponse(from, to, statisticsService.attendancePercent(total, weight), groups);
    }

    /** Tushum hisoboti: sana oralig'ida kun yoki oy bo'yicha; bo'sh davrlar 0 bilan to'ldiriladi */
    @Transactional(readOnly = true)
    public RevenueReportResponse revenueReport(LocalDate from, LocalDate to, String groupByText) {
        Long centerId = tenantScope.requireCenterId();
        validateRange(from, to);
        ReportGroupBy groupBy = ReportGroupBy.parse(groupByText);
        // "to" sanasi ham kirishi uchun keyingi kun boshigacha so'raymiz (Toshkent vaqti)
        List<RevenueRow> rows = reportRepository.revenue(centerId, AppTime.startOfDay(from),
                AppTime.startOfDay(to.plusDays(1)), groupBy);
        Map<String, BigDecimal> byPeriod = rows.stream().collect(Collectors.toMap(RevenueRow::period, RevenueRow::amount));

        List<RevenueReportResponse.RevenuePoint> items = new ArrayList<>();
        if (groupBy == ReportGroupBy.DAY) {
            for (LocalDate day = from; !day.isAfter(to); day = day.plusDays(1)) {
                items.add(point(day.toString(), byPeriod));
            }
        } else {
            for (YearMonth month = YearMonth.from(from); !month.isAfter(YearMonth.from(to)); month = month.plusMonths(1)) {
                items.add(point(month.toString(), byPeriod));
            }
        }
        BigDecimal total = items.stream().map(RevenueReportResponse.RevenuePoint::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        return new RevenueReportResponse(from, to, groupBy.apiName(), total, items);
    }

    /** Davr kaliti bo'yicha tushum nuqtasini yasaydi (topilmasa 0.00) */
    private RevenueReportResponse.RevenuePoint point(String period, Map<String, BigDecimal> byPeriod) {
        return new RevenueReportResponse.RevenuePoint(period,
                byPeriod.getOrDefault(period, BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP));
    }

    /** Sana oralig'ini tekshiradi: boshlanish tugashdan keyin bo'lmasin, 366 kundan oshmasin */
    private void validateRange(LocalDate from, LocalDate to) {
        if (from == null || to == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "from va to sanalari majburiy");
        }
        if (from.isAfter(to)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Boshlanish sanasi tugash sanasidan keyin bo'lmasligi kerak");
        }
        if (ChronoUnit.DAYS.between(from, to) > MAX_RANGE_DAYS) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Oraliq " + MAX_RANGE_DAYS + " kundan oshmasligi kerak");
        }
    }
}