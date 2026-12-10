package com.edutrack.report.service;

import com.edutrack.assignment.domain.StudentAssignmentStatus;
import com.edutrack.assignment.dto.StudentAssignmentResponse;
import com.edutrack.assignment.service.StudentAssignmentService;
import com.edutrack.assignment.service.SubmissionService;
import com.edutrack.center.domain.CenterStatus;
import com.edutrack.center.service.CenterService;
import com.edutrack.center.service.CenterSettingsService;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.time.AppTime;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.enrollment.service.StudentGroupsService;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.lesson.service.LessonQueryService;
import com.edutrack.payment.dto.PaymentResponse;
import com.edutrack.payment.service.DebtLine;
import com.edutrack.payment.service.DebtService;
import com.edutrack.payment.service.PaymentService;
import com.edutrack.report.domain.ReportGroupBy;
import com.edutrack.report.dto.AdminDashboard;
import com.edutrack.report.dto.DashboardResponse;
import com.edutrack.report.dto.ParentDashboard;
import com.edutrack.report.dto.StudentDashboard;
import com.edutrack.report.dto.SuperAdminDashboard;
import com.edutrack.report.dto.TeacherDashboard;
import com.edutrack.report.repository.AttendanceCounts;
import com.edutrack.report.repository.ReportRepository;
import com.edutrack.report.repository.RevenueRow;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.service.ParentStudentService;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Dashboard: kirgan foydalanuvchi roliga qarab tegishli ko'rsatkichlarni yig'adi. */
@Service
@RequiredArgsConstructor
public class DashboardService {

    /** Guruhlar to'liqligi ro'yxatidagi eng ko'p guruhlar soni */
    private static final int GROUP_FILL_LIMIT = 10;

    /** So'nggi to'lovlar soni */
    private static final int RECENT_PAYMENTS = 5;

    /** Yaqin muddatli vazifalar soni */
    private static final int UPCOMING_LIMIT = 5;

    /** O'rtacha davomat hisoblanadigan kunlar soni */
    private static final int ATTENDANCE_DAYS = 30;

    /** Tushum grafigidagi oylar soni */
    private static final int REVENUE_MONTHS = 6;

    /** Markazlar servisi (platforma statistikasi uchun) */
    private final CenterService centerService;

    /** Foydalanuvchilar servisi */
    private final UserService userService;

    /** Guruhlar servisi */
    private final GroupService groupService;

    /** Yozilishlar bo'yicha faqat o'qish servisi */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Darslar bo'yicha faqat o'qish servisi */
    private final LessonQueryService lessonQueryService;

    /** Topshirishlar servisi (tekshirilmaganlar soni uchun) */
    private final SubmissionService submissionService;

    /** To'lovlar servisi (so'nggi to'lovlar uchun) */
    private final PaymentService paymentService;

    /** Qarzdorlik servisi */
    private final DebtService debtService;

    /** Davomat va baho ko'rsatkichlarini hisoblovchi servis */
    private final StatisticsService statisticsService;

    /** Hisobot ma'lumotlarini o'qiydigan repository */
    private final ReportRepository reportRepository;

    /** Markaz sozlamalari servisi (valyuta uchun) */
    private final CenterSettingsService centerSettingsService;

    /** O'quvchining guruhlari servisi */
    private final StudentGroupsService studentGroupsService;

    /** O'quvchining vazifalari servisi */
    private final StudentAssignmentService studentAssignmentService;

    /** Ota-ona va farzand bog'lanishlari servisi */
    private final ParentStudentService parentStudentService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Kirgan foydalanuvchi roliga mos dashboard'ni qaytaradi */
    @Transactional(readOnly = true)
    public DashboardResponse get(Role role, Long userId) {
        return switch (role) {
            case SUPER_ADMIN -> superAdmin();
            case ADMIN -> admin();
            case TEACHER -> teacher(userId);
            case STUDENT -> student(userId);
            case PARENT -> parent(userId);
        };
    }

    /** Platforma egasi: markazlar, foydalanuvchilar va guruhlar soni */
    private DashboardResponse superAdmin() {
        return new SuperAdminDashboard("SUPER_ADMIN", centerService.countAll(),
                centerService.countByStatus(CenterStatus.ACTIVE), centerService.countByStatus(CenterStatus.SUSPENDED),
                userService.countAll(), groupService.countAll());
    }

    /** Markaz administratori: sonlar, tushum, qarz, davomat, guruhlar to'liqligi va so'nggi to'lovlar */
    private DashboardResponse admin() {
        Long centerId = tenantScope.requireCenterId();
        LocalDate today = AppTime.today();

        List<AdminDashboard.MonthAmount> revenueByMonth = lastMonthsRevenue(centerId, today);
        // Oxirgi element joriy oy
        BigDecimal monthRevenue = revenueByMonth.get(revenueByMonth.size() - 1).amount();

        // Qarzdorlar: faqat qarzi 0 dan katta va tizimda mavjud (o'chirilmagan) o'quvchilar
        List<DebtLine> positive = debtService.linesForCenter(null).stream().filter(l -> l.debt().signum() > 0).toList();
        Map<Long, User> students = userService.findInCenterByIds(
                positive.stream().map(DebtLine::studentId).collect(Collectors.toSet()));
        List<DebtLine> counted = positive.stream().filter(l -> students.containsKey(l.studentId())).toList();
        long debtorsCount = counted.stream().map(DebtLine::studentId).distinct().count();

        AttendanceCounts counts = reportRepository.attendanceTotalInRange(centerId, today.minusDays(ATTENDANCE_DAYS - 1), today);

        // Faol guruhlar va ularning to'liqligi (eng to'liq guruhlar birinchi)
        List<StudyGroup> groups = groupService.findActiveGroups();
        Map<Long, Long> enrolled = enrollmentQueryService.countActiveByGroupIds(
                groups.stream().map(StudyGroup::getId).toList());
        List<AdminDashboard.GroupFill> groupFill = groups.stream()
                .map(g -> new AdminDashboard.GroupFill(g.getId(), g.getName(),
                        enrolled.getOrDefault(g.getId(), 0L), g.getMaxStudents()))
                .sorted(Comparator.comparingDouble((AdminDashboard.GroupFill f) -> (double) f.enrolled() / f.max())
                        .reversed().thenComparing(AdminDashboard.GroupFill::groupName))
                .limit(GROUP_FILL_LIMIT)
                .toList();

        List<PaymentResponse> recent = paymentService.recent(RECENT_PAYMENTS);
        return new AdminDashboard("ADMIN", userService.countByRole(Role.STUDENT), userService.countByRole(Role.TEACHER),
                groups.size(), monthRevenue, centerSettingsService.get(centerId).currency(), debtorsCount,
                sumDebt(counted), statisticsService.attendancePercent(counts), revenueByMonth, groupFill, recent);
    }

    /** O'qituvchi: o'z guruhlari, bugungi darslar, tekshirilmagan topshirishlar va guruhlar xulosasi */
    private DashboardResponse teacher(Long teacherId) {
        LocalDate today = AppTime.today();
        List<StudyGroup> groups = groupService.findActiveGroupsOfTeacher(teacherId);
        List<Long> groupIds = groups.stream().map(StudyGroup::getId).toList();

        Map<Long, Long> enrolled = enrollmentQueryService.countActiveByGroupIds(groupIds);
        long studentsCount = enrollmentQueryService.countDistinctActiveStudents(groupIds);
        long pending = submissionService.countUngraded(groupIds);
        Map<Long, Long> todayLessonIds = lessonQueryService.lessonIdsByGroupsOnDate(groupIds, today);
        Map<Long, BigDecimal> attendance = statisticsService.groupAttendancePercent(groupIds);
        Map<Long, BigDecimal> grades = statisticsService.groupGradeAverage(groupIds);

        // Bugungi darslar: guruh bugun faoliyat oralig'ida va jadvalida bugungi hafta kuni bor
        List<TeacherDashboard.TodayLesson> todayLessons = new ArrayList<>();
        for (StudyGroup group : groups) {
            boolean inRange = !today.isBefore(group.getStartDate())
                    && (group.getEndDate() == null || !today.isAfter(group.getEndDate()));
            if (!inRange) {
                continue;
            }
            for (ScheduleSlot slot : group.getSchedule()) {
                if (slot.getDayOfWeek() == today.getDayOfWeek()) {
                    todayLessons.add(new TeacherDashboard.TodayLesson(group.getId(), group.getName(),
                            slot.getStartTime(), slot.getEndTime(), todayLessonIds.get(group.getId())));
                }
            }
        }
        todayLessons.sort(Comparator.comparing(TeacherDashboard.TodayLesson::startTime));

        BigDecimal zero = BigDecimal.ZERO.setScale(2);
        List<TeacherDashboard.GroupSummary> summaries = groups.stream()
                .map(g -> new TeacherDashboard.GroupSummary(g.getId(), g.getName(), enrolled.getOrDefault(g.getId(), 0L),
                        attendance.getOrDefault(g.getId(), zero), grades.getOrDefault(g.getId(), zero)))
                .toList();
        return new TeacherDashboard("TEACHER", groups.size(), studentsCount, pending, todayLessons, summaries);
    }

    /** O'quvchi: o'z davomati, bahosi, qarzi, guruhlari va yaqin muddatli vazifalari */
    private DashboardResponse student(Long studentId) {
        Long centerId = tenantScope.requireCenterId();
        BigDecimal zero = BigDecimal.ZERO.setScale(2);
        BigDecimal attendance = statisticsService.attendancePercentByStudent(List.of(studentId))
                .getOrDefault(studentId, zero);
        BigDecimal grade = statisticsService.gradeAverageByStudent(List.of(studentId)).getOrDefault(studentId, zero);

        List<StudentDashboard.GroupRef> groups = studentGroupsService.list(studentId, Role.STUDENT, studentId).stream()
                .map(g -> new StudentDashboard.GroupRef(g.group().id(), g.group().name()))
                .toList();

        // Barcha vazifalar muddat bo'yicha; muddati o'tmagan va baholanmaganlardan eng yaqin 5 tasi
        List<StudentAssignmentResponse> all = studentAssignmentService.list(studentId, null, null, Role.STUDENT,
                studentId, PageRequest.of(0, 100, Sort.by(Sort.Direction.ASC, "deadline"))).getContent();
        List<StudentDashboard.UpcomingAssignment> upcoming = all.stream()
                .filter(a -> !a.deadlinePassed() && a.status() != StudentAssignmentStatus.GRADED)
                .limit(UPCOMING_LIMIT)
                .map(a -> new StudentDashboard.UpcomingAssignment(a.assignmentId(), a.title(), a.groupName(),
                        a.deadline(), a.status() == StudentAssignmentStatus.SUBMITTED))
                .toList();
        return new StudentDashboard("STUDENT", attendance, grade, sumDebt(debtService.linesForStudent(studentId)),
                centerSettingsService.get(centerId).currency(), groups, upcoming);
    }

    /** Ota-ona: har farzand uchun davomat, baho va qarz (PARENT_PORTAL yoqilgan bo'lishi kerak) */
    private DashboardResponse parent(Long parentId) {
        Long centerId = tenantScope.requireCenterId();
        List<UserResponse> children = parentStudentService.listChildren(parentId);
        List<Long> childIds = children.stream().map(UserResponse::id).toList();
        Map<Long, BigDecimal> attendance = statisticsService.attendancePercentByStudent(childIds);
        Map<Long, BigDecimal> grades = statisticsService.gradeAverageByStudent(childIds);
        String currency = centerSettingsService.get(centerId).currency();
        BigDecimal zero = BigDecimal.ZERO.setScale(2);
        List<ParentDashboard.ChildSummary> summaries = children.stream()
                .map(c -> new ParentDashboard.ChildSummary(c.id(), c.firstName() + " " + c.lastName(),
                        attendance.getOrDefault(c.id(), zero), grades.getOrDefault(c.id(), zero),
                        sumDebt(debtService.linesForStudent(c.id())), currency))
                .toList();
        return new ParentDashboard("PARENT", summaries);
    }

    /** Oxirgi 6 oy tushumi (joriy oy oxirida), tushumsiz oylar 0 bilan */
    private List<AdminDashboard.MonthAmount> lastMonthsRevenue(Long centerId, LocalDate today) {
        YearMonth current = YearMonth.from(today);
        YearMonth first = current.minusMonths(REVENUE_MONTHS - 1);
        Instant from = AppTime.startOfDay(first.atDay(1));
        Instant to = AppTime.startOfDay(current.plusMonths(1).atDay(1));
        Map<String, BigDecimal> byPeriod = reportRepository.revenue(centerId, from, to, ReportGroupBy.MONTH).stream()
                .collect(Collectors.toMap(RevenueRow::period, RevenueRow::amount));
        List<AdminDashboard.MonthAmount> result = new ArrayList<>();
        for (YearMonth month = first; !month.isAfter(current); month = month.plusMonths(1)) {
            result.add(new AdminDashboard.MonthAmount(month.toString(),
                    byPeriod.getOrDefault(month.toString(), BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP)));
        }
        return result;
    }

    /** Qarz qatorlaridagi musbat qarzlar yig'indisi (ortiqcha to'lovlar hisobga olinmaydi) */
    private BigDecimal sumDebt(List<DebtLine> lines) {
        return lines.stream().map(DebtLine::debt).filter(d -> d.signum() > 0)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
    }
}