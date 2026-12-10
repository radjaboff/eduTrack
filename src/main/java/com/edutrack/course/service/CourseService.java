package com.edutrack.course.service;

import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.course.domain.Course;
import com.edutrack.course.domain.CourseStatus;
import com.edutrack.course.dto.CourseRequest;
import com.edutrack.course.dto.CourseResponse;
import com.edutrack.course.repository.CourseRepository;
import com.edutrack.course.repository.CourseSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

/** Kurslarni boshqarish. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class CourseService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "name", "price", "durationMonths", "status", "createdAt");

    /** Kurslar ombori */
    private final CourseRepository courseRepository;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Yangi kurs yaratadi */
    @Transactional
    public CourseResponse create(CourseRequest request) {
        Course course = Course.builder()
                .centerId(tenantScope.requireCenterId())
                .name(request.name())
                .description(request.description())
                .price(request.price())
                .durationMonths(request.durationMonths())
                .status(CourseStatus.ACTIVE)
                .build();
        return CourseResponse.from(courseRepository.save(course));
    }

    /** Kurslar ro'yxati; holat berilmasa faqat ACTIVE kurslar chiqadi */
    @Transactional(readOnly = true)
    public PageResponse<CourseResponse> list(String search, CourseStatus status, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        // Holat berilmasa standart ACTIVE (arxivdagilarni ko'rish uchun ?status=ARCHIVED)
        CourseStatus effectiveStatus = status == null ? CourseStatus.ACTIVE : status;
        Specification<Course> spec = CourseSpecifications.inCenter(centerId)
                .and(CourseSpecifications.hasStatus(effectiveStatus));
        if (search != null && !search.isBlank()) {
            spec = spec.and(CourseSpecifications.nameContains(search.trim()));
        }
        Page<CourseResponse> page = courseRepository.findAll(spec, pageable).map(CourseResponse::from);
        return PageResponse.from(page);
    }

    /** Bitta kursni qaytaradi */
    @Transactional(readOnly = true)
    public CourseResponse getById(Long id) {
        return CourseResponse.from(findInCenter(id));
    }

    /** Kurs ma'lumotlarini yangilaydi */
    @Transactional
    public CourseResponse update(Long id, CourseRequest request) {
        Course course = findInCenter(id);
        course.setName(request.name());
        course.setDescription(request.description());
        course.setPrice(request.price());
        course.setDurationMonths(request.durationMonths());
        return CourseResponse.from(course);
    }

    /** Kursni arxivlaydi (soft delete): mavjud guruhlar va tarix saqlanadi */
    @Transactional
    public void archive(Long id) {
        findInCenter(id).setStatus(CourseStatus.ARCHIVED);
    }

    /** Boshqa modullar uchun: markazdagi FAOL kursni qaytaradi (arxivlangan bo'lsa 409) */
    @Transactional(readOnly = true)
    public Course requireActiveCourse(Long id) {
        Course course = findInCenter(id);
        if (course.getStatus() != CourseStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Kurs arxivlangan (id=" + id + ")");
        }
        return course;
    }

    /** Kursni faqat joriy markaz ichidan topadi, yo'q bo'lsa 404 tashlaydi */
    private Course findInCenter(Long id) {
        return courseRepository.findByIdAndCenterId(id, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Kurs", id));
    }
}