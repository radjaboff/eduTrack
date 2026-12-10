package com.edutrack.group.service;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.course.domain.Course;
import com.edutrack.course.service.CourseService;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.GroupStatus;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.dto.CreateGroupRequest;
import com.edutrack.group.dto.GroupResponse;
import com.edutrack.group.dto.ScheduleSlotDto;
import com.edutrack.group.dto.UpdateGroupRequest;
import com.edutrack.group.repository.GroupSpecifications;
import com.edutrack.group.repository.StudyGroupRepository;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Guruhlarni boshqarish. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class GroupService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "name", "startDate", "endDate", "maxStudents", "status", "createdAt");

    /** Guruhlar ombori */
    private final StudyGroupRepository groupRepository;

    /** Kurslar servisi (faol kursni tekshirish uchun) */
    private final CourseService courseService;

    /** Foydalanuvchilar servisi (o'qituvchini tekshirish uchun) */
    private final UserService userService;

    /** Yozilganlar sonini beruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Yangi guruh yaratadi */
    @Transactional
    public GroupResponse create(CreateGroupRequest request) {
        Long centerId = tenantScope.requireCenterId();
        validateDates(request.startDate(), request.endDate());
        List<ScheduleSlot> slots = toSlots(request.schedule());
        Course course = courseService.requireActiveCourse(request.courseId());
        User teacher = userService.requireActiveInCenterWithRole(request.teacherId(), Role.TEACHER);
        StudyGroup group = StudyGroup.builder()
                .centerId(centerId)
                .course(course)
                .teacher(teacher)
                .name(request.name())
                .startDate(request.startDate())
                .endDate(request.endDate())
                .maxStudents(request.maxStudents())
                .lessonsPerModule(request.lessonsPerModule() != null ? request.lessonsPerModule() : 12)
                .status(GroupStatus.ACTIVE)
                .schedule(slots)
                .build();
        groupRepository.save(group);
        return GroupResponse.from(group, 0);
    }

    /**
     * Guruhlar ro'yxati: kurs, o'qituvchi, holat bo'yicha filtr, sahifalash.
     * restrictToTeacherId berilsa (o'qituvchi so'rasa), faqat o'sha o'qituvchining guruhlari chiqadi.
     */
    @Transactional(readOnly = true)
    public PageResponse<GroupResponse> list(Long courseId, Long teacherId, GroupStatus status,
                                            Long restrictToTeacherId, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        // O'qituvchi faqat o'z guruhlarini ko'radi: so'ralgan teacherId e'tiborga olinmaydi
        Long effectiveTeacherId = restrictToTeacherId != null ? restrictToTeacherId : teacherId;
        Specification<StudyGroup> spec = GroupSpecifications.inCenter(centerId);
        if (courseId != null) {
            spec = spec.and(GroupSpecifications.hasCourse(courseId));
        }
        if (effectiveTeacherId != null) {
            spec = spec.and(GroupSpecifications.hasTeacher(effectiveTeacherId));
        }
        if (status != null) {
            spec = spec.and(GroupSpecifications.hasStatus(status));
        }
        Page<StudyGroup> page = groupRepository.findAll(spec, pageable);
        // Sahifadagi barcha guruhlar uchun yozilganlar sonini bitta so'rovda olamiz
        List<Long> ids = page.getContent().stream().map(StudyGroup::getId).toList();
        Map<Long, Long> counts = enrollmentQueryService.countActiveByGroupIds(ids);
        Page<GroupResponse> mapped = page.map(g -> GroupResponse.from(g, counts.getOrDefault(g.getId(), 0L)));
        return PageResponse.from(mapped);
    }

    /** Bitta guruh; o'qituvchi faqat o'z guruhini ko'ra oladi (boshqasi 404) */
    @Transactional(readOnly = true)
    public GroupResponse getById(Long id, Long restrictToTeacherId) {
        StudyGroup group = requireVisible(id, restrictToTeacherId);
        return GroupResponse.from(group, enrollmentQueryService.countActive(id));
    }

    /** Guruhni yangilaydi; qatorni qulflaydi, shuning uchun yozilish bilan bir vaqtda sig'im buzilmaydi */
    @Transactional
    public GroupResponse update(Long id, UpdateGroupRequest request) {
        Long centerId = tenantScope.requireCenterId();
        StudyGroup group = groupRepository.findByIdAndCenterIdForUpdate(id, centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Guruh", id));
        validateDates(request.startDate(), request.endDate());
        List<ScheduleSlot> slots = toSlots(request.schedule());
        long enrolled = enrollmentQueryService.countActive(id);
        if (request.maxStudents() < enrolled) {
            throw new BusinessRuleException(ErrorCode.GROUP_CAPACITY_EXCEEDED,
                    "Sig'im hozirgi o'quvchilar sonidan (" + enrolled + ") kam bo'la olmaydi");
        }
        // O'qituvchi faqat o'zgargan bo'lsa tekshiramiz (getId proxy'ni yuklamaydi)
        if (!group.getTeacher().getId().equals(request.teacherId())) {
            group.setTeacher(userService.requireActiveInCenterWithRole(request.teacherId(), Role.TEACHER));
        }
        group.setName(request.name());
        group.setStartDate(request.startDate());
        group.setEndDate(request.endDate());
        group.setMaxStudents(request.maxStudents());
        if (request.lessonsPerModule() != null) {
            group.setLessonsPerModule(request.lessonsPerModule());
        }
        group.setStatus(request.status());
        // Jadvalni to'liq almashtiramiz
        group.getSchedule().clear();
        group.getSchedule().addAll(slots);
        return GroupResponse.from(group, enrolled);
    }

    /** Boshqa modullar uchun: guruhni topadi; o'qituvchi so'rasa faqat o'z guruhini ko'radi (aks holda 404) */
    @Transactional(readOnly = true)
    public StudyGroup requireVisible(Long id, Long restrictToTeacherId) {
        StudyGroup group = groupRepository.findByIdAndCenterId(id, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Guruh", id));
        if (restrictToTeacherId != null && !group.getTeacher().getId().equals(restrictToTeacherId)) {
            throw new ResourceNotFoundException("Guruh", id);
        }
        return group;
    }

    /**
     * Boshqa modullar uchun: guruh qatorini qulflab qaytaradi (yozilish/ko'chirish paytida sig'im tekshiruvi uchun).
     * MANDATORY: faqat tashqi tranzaksiya ichida chaqiriladi, shunda qulf chaqiruvchi tranzaksiya tugaguncha ushlanadi.
     */
    @Transactional(propagation = Propagation.MANDATORY)
    public StudyGroup lockForEnrollment(Long id) {
        return groupRepository.findByIdAndCenterIdForUpdate(id, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Guruh", id));
    }

    /** Tugash sanasi boshlanish sanasidan oldin bo'lmasligini tekshiradi */
    private void validateDates(LocalDate startDate, LocalDate endDate) {
        if (endDate != null && endDate.isBefore(startDate)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Tugash sanasi boshlanish sanasidan oldin bo'lishi mumkin emas");
        }
    }

    /** Jadval DTO'larini tekshirib (vaqt tartibi, kun takrorlanmasligi), entity ro'yxatiga aylantiradi */
    private List<ScheduleSlot> toSlots(List<ScheduleSlotDto> dtos) {
        // Ko'rilgan kunlar: bir kun uchun faqat bitta dars vaqti bo'lishi mumkin
        Set<DayOfWeek> seenDays = EnumSet.noneOf(DayOfWeek.class);
        List<ScheduleSlot> slots = new ArrayList<>();
        for (ScheduleSlotDto dto : dtos) {
            if (!dto.startTime().isBefore(dto.endTime())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "Dars boshlanish vaqti tugash vaqtidan oldin bo'lishi kerak (" + dto.dayOfWeek() + ")");
            }
            if (!seenDays.add(dto.dayOfWeek())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "Bir kun uchun bitta dars vaqti ko'rsatiladi: " + dto.dayOfWeek());
            }
            slots.add(new ScheduleSlot(dto.dayOfWeek(), dto.startTime(), dto.endTime()));
        }
        return slots;
    }


    /** Boshqa modullar uchun: guruhlarni kursi bilan birga bitta so'rovda yuklaydi (guruh id'si -> guruh) */
    @Transactional(readOnly = true)
    public Map<Long, StudyGroup> findWithCourseByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        return groupRepository.findByCenterIdAndIdIn(tenantScope.requireCenterId(), ids).stream()
                .collect(Collectors.toMap(StudyGroup::getId, Function.identity()));
    }


    /** Boshqa modullar uchun: joriy markazning faol guruhlari */
    @Transactional(readOnly = true)
    public List<StudyGroup> findActiveGroups() {
        return groupRepository.findByCenterIdAndStatus(tenantScope.requireCenterId(), GroupStatus.ACTIVE);
    }

    /** Boshqa modullar uchun: berilgan o'qituvchining faol guruhlari */
    @Transactional(readOnly = true)
    public List<StudyGroup> findActiveGroupsOfTeacher(Long teacherId) {
        return groupRepository.findByCenterIdAndTeacher_IdAndStatus(
                tenantScope.requireCenterId(), teacherId, GroupStatus.ACTIVE);
    }

    /** Barcha guruhlar soni (faqat platforma statistikasi uchun) */
    @Transactional(readOnly = true)
    public long countAll() {
        return groupRepository.count();
    }
}