package com.edutrack.common.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.dao.DataIntegrityViolationException;
import java.time.Instant;
import java.util.List;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

/**
 * Barcha controller'lardagi xatolarni bir joyda ushlab, yagona formatda qaytaradi.
 */
@Slf4j // log o'zgaruvchisini beradi
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** O'zimiz tashlagan xatolar (topilmadi, biznes qoidasi va hokazo) */
    @ExceptionHandler(AppException.class)
    public ResponseEntity<ErrorResponse> handleApp(AppException ex, HttpServletRequest request) {
        return build(ex.getErrorCode(), ex.getMessage(), null, request);
    }

    /** Bitta maydonga bog'langan validatsiya xatosi: errors ro'yxatida shu maydon ko'rsatiladi */
    @ExceptionHandler(FieldValidationException.class)
    public ResponseEntity<ErrorResponse> handleField(FieldValidationException ex, HttpServletRequest request) {
        List<ErrorResponse.FieldErrorDetail> errors =
                List.of(new ErrorResponse.FieldErrorDetail(ex.getField(), ex.getMessage()));
        return build(ErrorCode.VALIDATION_ERROR, ex.getMessage(), errors, request);
    }

    /** @Valid bilan tekshirilgan DTO'dagi validatsiya xatolari */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex,
                                                          HttpServletRequest request) {
        // Har bir xato maydonni (field, xabar) juftligiga aylantiramiz
        List<ErrorResponse.FieldErrorDetail> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ErrorResponse.FieldErrorDetail(fe.getField(), fe.getDefaultMessage()))
                .toList();
        return build(ErrorCode.VALIDATION_ERROR, "Kiritilgan ma'lumotlar noto'g'ri", errors, request);
    }

    /** @RequestParam va @PathVariable'dagi validatsiya xatolari */
    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraint(ConstraintViolationException ex,
                                                          HttpServletRequest request) {
        List<ErrorResponse.FieldErrorDetail> errors = ex.getConstraintViolations().stream()
                .map(v -> new ErrorResponse.FieldErrorDetail(v.getPropertyPath().toString(), v.getMessage()))
                .toList();
        return build(ErrorCode.VALIDATION_ERROR, "Kiritilgan ma'lumotlar noto'g'ri", errors, request);
    }

    /** So'rov tanasi (JSON) noto'g'ri yoki o'qib bo'lmaydigan bo'lganda */
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex,
                                                          HttpServletRequest request) {
        return build(ErrorCode.VALIDATION_ERROR, "So'rov tanasi (JSON) noto'g'ri", null, request);
    }

    /** Rolga ruxsat yo'q bo'lganda (@PreAuthorize) */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex,
                                                            HttpServletRequest request) {
        return build(ErrorCode.ACCESS_DENIED, "Bu amal uchun ruxsat yo'q", null, request);
    }

    /** Mavjud bo'lmagan manzilga murojaat qilinganda */
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResource(NoResourceFoundException ex,
                                                          HttpServletRequest request) {
        return build(ErrorCode.NOT_FOUND, "Manzil topilmadi", null, request);
    }

    /** Endpoint bor, lekin HTTP metod noto'g'ri bo'lganda (masalan, GET o'rniga POST) */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ErrorResponse> handleMethodNotAllowed(HttpRequestMethodNotSupportedException ex,
                                                                HttpServletRequest request) {
        return build(ErrorCode.METHOD_NOT_ALLOWED, "Bu HTTP metod qo'llab-quvvatlanmaydi", null, request);
    }

    /** Bazadagi cheklov buzilganda (masalan, bir vaqtda bir xil telefon bilan ikki yozuv) */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleIntegrity(DataIntegrityViolationException ex,
                                                         HttpServletRequest request) {
        log.warn("Ma'lumot yaxlitligi buzildi: {}", request.getRequestURI(), ex);
        return build(ErrorCode.CONFLICT, "Bunday ma'lumot allaqachon mavjud yoki bog'liq yozuvlar bor", null, request);
    }

    /** Yuklanayotgan fayl hajmi Spring sozlamasidagi chegaradan oshganda */
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleUploadTooLarge(MaxUploadSizeExceededException ex,
                                                              HttpServletRequest request) {
        return build(ErrorCode.FILE_TOO_LARGE, "Yuklanayotgan fayl hajmi ruxsat etilganidan katta", null, request);
    }

    /** So'rov parametri noto'g'ri turda bo'lganda (masalan, noma'lum enum qiymati yoki noto'g'ri sana) */
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex,
                                                            HttpServletRequest request) {
        return build(ErrorCode.VALIDATION_ERROR, "Parametr qiymati noto'g'ri: " + ex.getName(), null, request);
    }

    /** Majburiy parametr yoki fayl qismi yuborilmaganda */
    @ExceptionHandler({MissingServletRequestParameterException.class, MissingServletRequestPartException.class})
    public ResponseEntity<ErrorResponse> handleMissingParameter(Exception ex, HttpServletRequest request) {
        return build(ErrorCode.VALIDATION_ERROR, "Majburiy parametr yoki fayl yuborilmagan", null, request);
    }

    /** Kutilmagan xatolar: tafsilot foydalanuvchiga ko'rsatilmaydi, faqat logga yoziladi */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Kutilmagan xato: {}", request.getRequestURI(), ex);
        return build(ErrorCode.INTERNAL_ERROR, "Ichki server xatosi", null, request);
    }

    /** Yagona ErrorResponse yig'ib, kodga mos status bilan qaytaradi */
    private ResponseEntity<ErrorResponse> build(ErrorCode code,
                                                String message,
                                                List<ErrorResponse.FieldErrorDetail> errors,
                                                HttpServletRequest request) {
        ErrorResponse body = new ErrorResponse(
                false, code.name(), message, errors, Instant.now(), request.getRequestURI());
        return ResponseEntity.status(code.getStatus()).body(body);
    }
}