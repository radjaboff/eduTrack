package com.edutrack.payment.service;

import com.edutrack.center.domain.PaymentModel;
import com.edutrack.center.service.CenterSettingsService;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.time.AppTime;
import com.edutrack.common.web.SortValidator;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.enrollment.service.EnrollmentSpanView;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.lesson.service.LessonQueryService;
import com.edutrack.payment.debt.DebtCalculationStrategy;
import com.edutrack.payment.debt.DebtContext;
import com.edutrack.payment.debt.DebtStrategyFactory;
import com.edutrack.payment.dto.DebtResponse;
import com.edutrack.payment.dto.DebtorResponse;
import com.edutrack.payment.dto.PaymentResponse;
import com.edutrack.payment.repository.PaymentRepository;
import com.edutrack.payment.repository.PaymentTotal;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Qarzdorlikni hisoblash: o'quvchi qarzi va qarzdorlar ro'yxati. Hisob markaz to'lov turiga bog'liq. */
@Service
@RequiredArgsConstructor
public class DebtService {

    /** Qarzdorlar ro'yxatini saralash mumkin bo'lgan maydonlar */
    private static final Set<String> DEBTOR_SORT_FIELDS = Set.of("debt", "lastPaymentAt");

    /** To'lovlar ombori (jami to'lovlar uchun) */
    private final PaymentRepository paymentRepository;

    /** Yozilishlar bo'yicha faqat o'qish servisi (o'quvchi guruhda qachondan qachongacha bo'lgani) */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Guruhlar servisi (guruh va kurs ma'lumoti uchun) */
    private final GroupService groupService;

    /** Darslar bo'yicha faqat o'qish servisi (darsbay hisob uchun) */
    private final LessonQueryService lessonQueryService;

    /** Markaz sozlamalari servisi (to'lov turi va valyuta uchun) */
    private final CenterSettingsService centerSettingsService;

    /** To'lov turiga mos strategiyani tanlovchi */
    private final DebtStrategyFactory strategyFactory;

    /** Foydalanuvchilar servisi (ismlar va telefonlar uchun) */
    private final UserService userService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** O'quvchi va guruh juftligi (xaritalar uchun kalit) */
    private record PairKey(Long studentId, Long groupId) {
    }

    /**
     * O'quvchining qarzdorlik hisoboti. Ko'ruvchi huquqi: ADMIN hammasini, STUDENT faqat o'zini,
     * PARENT faqat farzandini (PARENT_PORTAL yoqilgan bo'lsa) ko'radi.
     */
    @Transactional(readOnly = true)
    public DebtResponse getStudentDebt(Long studentId, Long groupId, Role viewerRole, Long viewerId) {
        Long centerId = tenantScope.requireCenterId();
        User student = userService.requireStudentInCenter(studentId);
        studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);

        List<EnrollmentSpanView> spans = enrollmentQueryService.findSpansByStudent(studentId);
        if (groupId != null) {
            spans = spans.stream().filter(span -> span.groupId().equals(groupId)).toList();
        }
        List<DebtLine> lines = buildLines(centerId, spans, paymentRepository.findTotalsByStudent(centerId, studentId));

        List<DebtResponse.DebtGroupItem> items = lines.stream()
                .map(l -> new DebtResponse.DebtGroupItem(l.groupId(), l.groupName(), l.courseName(),
                        l.paymentModel(), l.expected(), l.paid(), l.debt()))
                .toList();
        return new DebtResponse(
                new PaymentResponse.StudentRef(student.getId(), student.getFirstName() + " " + student.getLastName()),
                centerSettingsService.get(centerId).currency(),
                items,
                sum(lines, DebtLine::expected), sum(lines, DebtLine::paid), sum(lines, DebtLine::debt));
    }

    /** Qarzdorlar ro'yxati (faqat qarzi 0 dan katta juftliklar), saralash va sahifalash xotirada bajariladi */
    @Transactional(readOnly = true)
    public PageResponse<DebtorResponse> listDebtors(Long groupId, Pageable pageable) {
        SortValidator.validate(pageable, DEBTOR_SORT_FIELDS);
        if (groupId != null) {
            // Begona markaz guruhi bo'lsa 404 qaytadi
            groupService.requireVisible(groupId, null);
        }
        List<DebtLine> debtLines = linesForCenter(groupId).stream().filter(l -> l.debt().signum() > 0).toList();
        Map<Long, User> students = userService.findInCenterByIds(
                debtLines.stream().map(DebtLine::studentId).collect(Collectors.toSet()));

        // Saralash: so'ralgan maydon va yo'nalish bo'yicha (standart: qarz kamayish tartibida)
        Sort.Order order = pageable.getSort().stream().findFirst().orElse(Sort.Order.desc("debt"));
        Comparator<DebtorResponse> comparator = "lastPaymentAt".equals(order.getProperty())
                ? Comparator.comparing(DebtorResponse::lastPaymentAt, Comparator.nullsFirst(Comparator.<Instant>naturalOrder()))
                : Comparator.comparing(DebtorResponse::debt);
        if (order.isDescending()) {
            comparator = comparator.reversed();
        }
        List<DebtorResponse> all = debtLines.stream()
                .filter(l -> students.containsKey(l.studentId()))
                .map(l -> toDebtor(l, students.get(l.studentId())))
                .sorted(comparator)
                .toList();

        // Qo'lda sahifalash
        int fromIndex = (int) Math.min(pageable.getOffset(), all.size());
        int toIndex = Math.min(fromIndex + pageable.getPageSize(), all.size());
        return PageResponse.from(new PageImpl<>(all.subList(fromIndex, toIndex), pageable, all.size()));
    }

    /** Markazdagi barcha o'quvchi-guruh juftliklari bo'yicha qarz hisobi (guruh berilsa shu guruh bilan cheklanadi) */
    @Transactional(readOnly = true)
    public List<DebtLine> linesForCenter(Long groupId) {
        Long centerId = tenantScope.requireCenterId();
        List<EnrollmentSpanView> spans = enrollmentQueryService.findSpansByCenter(groupId);
        return buildLines(centerId, spans, paymentRepository.findTotalsByCenter(centerId));
    }

    /** Yozilish davrlari va to'lovlar asosida har juftlik uchun kutilgan, to'langan va qarz summalarini hisoblaydi */
    private List<DebtLine> buildLines(Long centerId, List<EnrollmentSpanView> spans, List<PaymentTotal> totalRows) {
        if (spans.isEmpty()) {
            return List.of();
        }
        // Markazning joriy to'lov turi va unga mos strategiya
        PaymentModel model = centerSettingsService.get(centerId).paymentModel();
        DebtCalculationStrategy strategy = strategyFactory.get(model);
        Set<Long> groupIds = spans.stream().map(EnrollmentSpanView::groupId).collect(Collectors.toSet());
        Map<Long, StudyGroup> groups = groupService.findWithCourseByIds(groupIds);
        LocalDate today = AppTime.today();
        // Dars sanalari faqat darsbay hisobda kerak (boshqa turlarda ortiqcha so'rov yo'q)
        Map<Long, List<LocalDate>> lessonDates = model == PaymentModel.PER_LESSON
                ? lessonQueryService.lessonDatesByGroups(groupIds, today)
                : Map.of();
        Map<PairKey, PaymentTotal> totals = totalRows.stream()
                .collect(Collectors.toMap(t -> new PairKey(t.getStudentId(), t.getGroupId()), Function.identity()));

        List<DebtLine> lines = new ArrayList<>();
        for (EnrollmentSpanView span : spans) {
            StudyGroup group = groups.get(span.groupId());
            if (group == null) {
                continue;
            }
            // Hisoblash davri: birinchi yozilgan kundan bugungacha (guruhdan chiqqan bo'lsa chiqqan kungacha)
            LocalDate from = AppTime.toLocalDate(span.firstEnrolledAt());
            LocalDate to = (span.active() || span.lastLeftAt() == null) ? today : AppTime.toLocalDate(span.lastLeftAt());
            if (to.isBefore(from)) {
                to = from;
            }
            DebtContext context = new DebtContext(group.getCourse().getPrice(), group.getCourse().getDurationMonths(),
                    from, to, lessonDates.getOrDefault(span.groupId(), List.of()));
            BigDecimal expected = strategy.expectedAmount(context);
            PaymentTotal total = totals.get(new PairKey(span.studentId(), span.groupId()));
            BigDecimal paid = total == null
                    ? BigDecimal.ZERO.setScale(2)
                    : total.getTotal().setScale(2, RoundingMode.HALF_UP);
            lines.add(new DebtLine(span.studentId(), span.groupId(), group.getName(), group.getCourse().getName(),
                    model, expected, paid, expected.subtract(paid), total == null ? null : total.getLastPaidAt()));
        }
        return lines;
    }

    /** Qarz qatori va o'quvchidan qarzdor javobini yasaydi */
    private DebtorResponse toDebtor(DebtLine line, User student) {
        return new DebtorResponse(
                new DebtorResponse.StudentRef(student.getId(),
                        student.getFirstName() + " " + student.getLastName(), student.getPhone()),
                line.groupId(), line.groupName(), line.expected(), line.paid(), line.debt(), line.lastPaymentAt());
    }

    /** Qatorlardagi tanlangan summalarni qo'shib, 2 xona aniqlikda qaytaradi */
    private BigDecimal sum(List<DebtLine> lines, Function<DebtLine, BigDecimal> extractor) {
        return lines.stream().map(extractor).reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
    }


    /** Boshqa modullar uchun: o'quvchining qarz qatorlari (huquq tekshiruvisiz, faqat joriy markaz ichida) */
    @Transactional(readOnly = true)
    public List<DebtLine> linesForStudent(Long studentId) {
        Long centerId = tenantScope.requireCenterId();
        return buildLines(centerId, enrollmentQueryService.findSpansByStudent(studentId),
                paymentRepository.findTotalsByStudent(centerId, studentId));
    }
}