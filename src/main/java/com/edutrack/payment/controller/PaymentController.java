package com.edutrack.payment.controller;

import com.edutrack.auth.security.AuthPrincipal;
import com.edutrack.common.response.ApiResponse;
import com.edutrack.common.response.PageResponse;
import com.edutrack.payment.domain.PaymentMethod;
import com.edutrack.payment.dto.CreatePaymentRequest;
import com.edutrack.payment.dto.DebtResponse;
import com.edutrack.payment.dto.DebtorResponse;
import com.edutrack.payment.dto.PaymentResponse;
import com.edutrack.payment.dto.StudentPaymentsResponse;
import com.edutrack.payment.service.DebtService;
import com.edutrack.payment.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/** To'lovlar va qarzdorlik endpointlari: yozish faqat ADMIN, o'quvchi hisobotini STUDENT va PARENT ham ko'radi. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Payments", description = "To'lovlar va qarzdorlik")
public class PaymentController {

    /** To'lovlar biznes-mantig'i */
    private final PaymentService paymentService;

    /** Qarzdorlik hisobi */
    private final DebtService debtService;

    /** To'lov qabul qiladi (201 Created) */
    @PostMapping("/payments")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "To'lov qabul qilish")
    public ResponseEntity<ApiResponse<PaymentResponse>> create(@Valid @RequestBody CreatePaymentRequest request) {
        PaymentResponse created = paymentService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok("To'lov qabul qilindi", created));
    }

    /** Ro'yxat: ?studentId=&groupId=&method=CASH&from=2027-01-01&to=2027-01-31&page=0&size=20&sort=paidAt,desc */
    @GetMapping("/payments")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "To'lovlar ro'yxati (filtr, sahifalash)")
    public ApiResponse<PageResponse<PaymentResponse>> list(
            @RequestParam(required = false) Long studentId,
            @RequestParam(required = false) Long groupId,
            @RequestParam(required = false) PaymentMethod method,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @ParameterObject @PageableDefault(size = 20, sort = "paidAt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(paymentService.list(studentId, groupId, method, from, to, pageable));
    }

    /** To'lovni bekor qiladi (204 No Content) */
    @DeleteMapping("/payments/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "To'lovni bekor qilish")
    public ResponseEntity<Void> cancel(@PathVariable Long id, @AuthenticationPrincipal AuthPrincipal principal) {
        paymentService.cancel(id, principal.getUserId());
        return ResponseEntity.noContent().build();
    }

    /** Qarzdorlar: ?groupId=&page=0&size=20&sort=debt,desc (saralash: debt yoki lastPaymentAt) */
    @GetMapping("/payments/debtors")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Qarzdorlar ro'yxati")
    public ApiResponse<PageResponse<DebtorResponse>> debtors(
            @RequestParam(required = false) Long groupId,
            @ParameterObject @PageableDefault(size = 20, sort = "debt", direction = Sort.Direction.DESC)
            Pageable pageable) {
        return ApiResponse.ok(debtService.listDebtors(groupId, pageable));
    }

    /** O'quvchining to'lovlar tarixi */
    @GetMapping("/students/{studentId}/payments")
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT','PARENT')")
    @Operation(summary = "O'quvchi to'lovlari")
    public ApiResponse<StudentPaymentsResponse> studentPayments(@PathVariable Long studentId,
                                                                @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(paymentService.studentPayments(studentId, principal.getRole(), principal.getUserId()));
    }

    /** O'quvchining qarzdorlik hisoboti: ?groupId= */
    @GetMapping("/students/{studentId}/debt")
    @PreAuthorize("hasAnyRole('ADMIN','STUDENT','PARENT')")
    @Operation(summary = "O'quvchi qarzdorligi")
    public ApiResponse<DebtResponse> studentDebt(@PathVariable Long studentId,
                                                 @RequestParam(required = false) Long groupId,
                                                 @AuthenticationPrincipal AuthPrincipal principal) {
        return ApiResponse.ok(debtService.getStudentDebt(studentId, groupId, principal.getRole(), principal.getUserId()));
    }
}
