package com.edutrack.payment.service;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.time.AppTime;
import com.edutrack.common.web.SortValidator;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.payment.domain.Payment;
import com.edutrack.payment.domain.PaymentMethod;
import com.edutrack.payment.dto.CreatePaymentRequest;
import com.edutrack.payment.dto.PaymentResponse;
import com.edutrack.payment.dto.StudentPaymentsResponse;
import com.edutrack.payment.repository.PaymentRepository;
import com.edutrack.payment.repository.PaymentSpecifications;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

/** To'lovlarni qabul qilish, ro'yxatlash, bekor qilish va o'quvchi to'lovlar tarixi. */
@Service
@RequiredArgsConstructor
public class PaymentService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "paidAt", "amount", "createdAt");

    /** Soat farqlari uchun ruxsat etilgan "kelajak" chegarasi (soniyada) */
    private static final long FUTURE_TOLERANCE_SECONDS = 60;

    /** To'lovlar ombori */
    private final PaymentRepository paymentRepository;

    /** Guruhlar servisi (guruh tekshiruvi uchun) */
    private final GroupService groupService;

    /** Foydalanuvchilar servisi (o'quvchi tekshiruvi uchun) */
    private final UserService userService;

    /** Yozilishlar bo'yicha faqat o'qish servisi (o'quvchi guruhga yozilganini tekshirish uchun) */
    private final EnrollmentQueryService enrollmentQueryService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** To'lov qabul qiladi; o'quvchi shu guruhga yozilgan bo'lishi (hozir yoki avval) shart */
    @Transactional
    public PaymentResponse create(CreatePaymentRequest request) {
        Long centerId = tenantScope.requireCenterId();
        Instant paidAt = request.paidAt() == null ? Instant.now() : request.paidAt();
        if (paidAt.isAfter(Instant.now().plusSeconds(FUTURE_TOLERANCE_SECONDS))) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "To'lov sanasi kelajakda bo'lishi mumkin emas");
        }
        StudyGroup group = groupService.requireVisible(request.groupId(), null);
        User student = userService.requireStudentInCenter(request.studentId());
        if (!enrollmentQueryService.hasEverEnrolled(student.getId(), group.getId())) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "O'quvchi bu guruhga yozilmagan");
        }
        Payment payment = Payment.builder()
                .centerId(centerId)
                .student(student)
                .group(group)
                .amount(request.amount().setScale(2, RoundingMode.HALF_UP))
                .method(request.method())
                .paidAt(paidAt)
                .note(request.note())
                .build();
        return PaymentResponse.from(paymentRepository.save(payment));
    }

    /** To'lovlar ro'yxati: o'quvchi, guruh, usul va sana oralig'i bo'yicha filtr, sahifalash */
    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> list(Long studentId, Long groupId, PaymentMethod method,
                                              LocalDate from, LocalDate to, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        if (from != null && to != null && from.isAfter(to)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Boshlanish sanasi tugash sanasidan keyin bo'lmasligi kerak");
        }
        Specification<Payment> spec = PaymentSpecifications.inCenter(centerId)
                .and(PaymentSpecifications.notCancelled());
        if (studentId != null) {
            spec = spec.and(PaymentSpecifications.forStudent(studentId));
        }
        if (groupId != null) {
            spec = spec.and(PaymentSpecifications.inGroup(groupId));
        }
        if (method != null) {
            spec = spec.and(PaymentSpecifications.hasMethod(method));
        }
        if (from != null) {
            spec = spec.and(PaymentSpecifications.paidFrom(AppTime.startOfDay(from)));
        }
        if (to != null) {
            // "to" sanasi ham kirishi uchun keyingi kun boshigacha
            spec = spec.and(PaymentSpecifications.paidBefore(AppTime.startOfDay(to.plusDays(1))));
        }
        Page<PaymentResponse> page = paymentRepository.findAll(spec, pageable).map(PaymentResponse::from);
        return PageResponse.from(page);
    }

    /** To'lovni bekor qiladi (soft delete): ro'yxat va qarz hisobidan chiqadi, kim va qachon bekor qilgani saqlanadi */
    @Transactional
    public void cancel(Long paymentId, Long adminId) {
        Payment payment = paymentRepository
                .findByIdAndCenterIdAndCancelledFalse(paymentId, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("To'lov", paymentId));
        payment.setCancelled(true);
        payment.setCancelledAt(Instant.now());
        payment.setCancelledById(adminId);
    }

    /** O'quvchining to'lovlar tarixi (ADMIN, STUDENT o'zi yoki PARENT farzandi uchun) */
    @Transactional(readOnly = true)
    public StudentPaymentsResponse studentPayments(Long studentId, Role viewerRole, Long viewerId) {
        Long centerId = tenantScope.requireCenterId();
        User student = userService.requireStudentInCenter(studentId);
        studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);
        Specification<Payment> spec = PaymentSpecifications.inCenter(centerId)
                .and(PaymentSpecifications.notCancelled())
                .and(PaymentSpecifications.forStudent(studentId));
        List<PaymentResponse> items = paymentRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "paidAt")).stream()
                .map(PaymentResponse::from)
                .toList();
        BigDecimal totalPaid = items.stream().map(PaymentResponse::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        return new StudentPaymentsResponse(
                new PaymentResponse.StudentRef(student.getId(), student.getFirstName() + " " + student.getLastName()),
                totalPaid, items);
    }


    /** So'nggi to'lovlar (bekor qilinmaganlar, yangisi birinchi); dashboard uchun */
    @Transactional(readOnly = true)
    public List<PaymentResponse> recent(int limit) {
        Specification<Payment> spec = PaymentSpecifications.inCenter(tenantScope.requireCenterId())
                .and(PaymentSpecifications.notCancelled());
        return paymentRepository.findAll(spec, PageRequest.of(0, limit, Sort.by(Sort.Direction.DESC, "paidAt")))
                .stream()
                .map(PaymentResponse::from)
                .toList();
    }
}
