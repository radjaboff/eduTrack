package com.edutrack.lesson.service;

import com.edutrack.center.service.CenterHolidayService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.lesson.domain.Lesson;
import com.edutrack.lesson.domain.LessonStatus;
import com.edutrack.lesson.dto.CreateLessonRequest;
import com.edutrack.lesson.dto.GenerateLessonsRequest;
import com.edutrack.lesson.dto.GenerateModuleRequest;
import com.edutrack.lesson.dto.LessonResponse;
import com.edutrack.lesson.dto.RescheduleLessonRequest;
import com.edutrack.lesson.dto.RescheduleMode;
import com.edutrack.lesson.dto.UpdateLessonRequest;
import com.edutrack.lesson.repository.GroupLessonRef;
import com.edutrack.lesson.repository.LessonRepository;
import com.edutrack.lesson.repository.LessonSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/** Darslarni boshqarish. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class LessonService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "lessonDate", "createdAt");

    /** Avtomatik yaratishda ruxsat etilgan eng katta oraliq (kunlarda) */
    private static final long MAX_GENERATE_DAYS = 366;

    /** Darslar ombori */
    private final LessonRepository lessonRepository;

    /** Guruhlar servisi (guruh ko'rinishini tekshirish uchun) */
    private final GroupService groupService;

    /** Markaz bayram kunlari servisi (avtomatik tashlab o'tish uchun) */
    private final CenterHolidayService holidayService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Guruhga bitta dars qo'shadi; o'qituvchi faqat o'z guruhiga qo'sha oladi */
    @Transactional
    public LessonResponse create(Long groupId, CreateLessonRequest request, Long restrictToTeacherId) {
        StudyGroup group = groupService.requireVisible(groupId, restrictToTeacherId);
        LocalDate date = request.lessonDate();
        if (date.isBefore(group.getStartDate())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Dars sanasi guruh boshlanish sanasidan oldin bo'lishi mumkin emas");
        }
        if (group.getEndDate() != null && date.isAfter(group.getEndDate())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Dars sanasi guruh tugash sanasidan keyin bo'lishi mumkin emas");
        }
        if (lessonRepository.existsByGroup_IdAndLessonDate(groupId, date)) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu sanada guruhda dars allaqachon mavjud");
        }
        Lesson lesson = Lesson.builder()
                .centerId(tenantScope.requireCenterId())
                .group(group)
                .lessonDate(date)
                .topic(request.topic())
                .build();
        return LessonResponse.from(lessonRepository.save(lesson));
    }

    /** Guruh darslari: sana oralig'i bo'yicha filtr, sahifalash va saralash */
    @Transactional(readOnly = true)
    public PageResponse<LessonResponse> list(Long groupId, LocalDate from, LocalDate to,
                                             Long restrictToTeacherId, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        groupService.requireVisible(groupId, restrictToTeacherId);
        Specification<Lesson> spec = LessonSpecifications.inCenter(centerId)
                .and(LessonSpecifications.inGroup(groupId));
        if (from != null) {
            spec = spec.and(LessonSpecifications.dateFrom(from));
        }
        if (to != null) {
            spec = spec.and(LessonSpecifications.dateTo(to));
        }
        Page<LessonResponse> page = lessonRepository.findAll(spec, pageable).map(LessonResponse::from);
        return PageResponse.from(page);
    }

    /**
     * Guruh jadvali asosida berilgan oraliqda darslarni yaratadi.
     * Guruh boshlanish/tugash sanalaridan tashqari kunlar va allaqachon mavjud darslar o'tkazib yuboriladi.
     */
    @Transactional
    public List<LessonResponse> generate(Long groupId, GenerateLessonsRequest request) {
        Long centerId = tenantScope.requireCenterId();
        if (request.from().isAfter(request.to())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Boshlanish sanasi tugash sanasidan keyin bo'lmasligi kerak");
        }
        if (ChronoUnit.DAYS.between(request.from(), request.to()) > MAX_GENERATE_DAYS) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Oraliq " + MAX_GENERATE_DAYS + " kundan oshmasligi kerak");
        }
        StudyGroup group = groupService.requireVisible(groupId, null);
        // Guruh faoliyat oralig'iga qirqamiz
        LocalDate effectiveFrom = request.from().isBefore(group.getStartDate()) ? group.getStartDate() : request.from();
        LocalDate effectiveTo = group.getEndDate() != null && group.getEndDate().isBefore(request.to())
                ? group.getEndDate() : request.to();
        if (effectiveFrom.isAfter(effectiveTo)) {
            return List.of();
        }
        // Guruh darslari o'tadigan hafta kunlari
        Set<DayOfWeek> lessonDays = group.getSchedule().stream()
                .map(ScheduleSlot::getDayOfWeek)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(DayOfWeek.class)));
        // Markaz bayram kunlari va allaqachon yaratilgan sanalar
        Set<LocalDate> holidays = holidayService.findHolidayDatesFrom(centerId, effectiveFrom);
        Set<LocalDate> existing = new HashSet<>(lessonRepository.findLessonDates(groupId, effectiveFrom, effectiveTo));
        List<Lesson> toCreate = new ArrayList<>();
        for (LocalDate date = effectiveFrom; !date.isAfter(effectiveTo); date = date.plusDays(1)) {
            if (lessonDays.contains(date.getDayOfWeek())
                    && !holidays.contains(date)
                    && !existing.contains(date)) {
                toCreate.add(Lesson.builder().centerId(centerId).group(group).lessonDate(date).build());
            }
        }
        return lessonRepository.saveAll(toCreate).stream().map(LessonResponse::from).toList();
    }

    /**
     * Modul asosida N ta (standart guruh.lessonsPerModule) darsni avtomatik yaratadi.
     * Guruh jadvalidagi kunlarga moslab, yakshanba (jadvalda bo'lmasa) va markaz bayramlarini avtomatik tashlab o'tadi.
     */
    @Transactional
    public List<LessonResponse> generateModule(Long groupId, GenerateModuleRequest request) {
        Long centerId = tenantScope.requireCenterId();
        StudyGroup group = groupService.requireVisible(groupId, null);
        Set<DayOfWeek> lessonDays = extractLessonDays(group);

        int moduleNumber = request != null && request.moduleNumber() != null
                ? request.moduleNumber()
                : lessonRepository.findMaxModuleNumber(groupId) + 1;
        int lessonsCount = request != null && request.lessonsCount() != null
                ? request.lessonsCount()
                : group.getLessonsPerModule();

        List<Lesson> existingInModule = lessonRepository
                .findByGroup_IdAndModuleNumberOrderByLessonOrderAscLessonDateAsc(groupId, moduleNumber);
        if (!existingInModule.isEmpty()) {
            throw new BusinessRuleException(ErrorCode.CONFLICT,
                    moduleNumber + "-modul uchun darslar allaqachon yaratilgan");
        }

        LocalDate defaultStart = lessonRepository.findMaxLessonDate(groupId)
                .map(d -> d.plusDays(1))
                .orElse(group.getStartDate());
        LocalDate start = request != null && request.startDate() != null ? request.startDate() : defaultStart;
        if (start.isBefore(group.getStartDate())) {
            start = group.getStartDate();
        }
        if (group.getEndDate() != null && start.isAfter(group.getEndDate())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Modul boshlanish sanasi guruh tugash sanasidan keyin bo'lishi mumkin emas");
        }

        Set<LocalDate> holidays = holidayService.findHolidayDatesFrom(centerId, start);
        Set<LocalDate> occupiedDates = new HashSet<>(lessonRepository.findLessonDatesFrom(groupId, start));
        List<LocalDate> dates = pickNextValidDates(start, group.getEndDate(), lessonDays, holidays, occupiedDates, lessonsCount);

        List<Lesson> toCreate = new ArrayList<>(dates.size());
        for (int i = 0; i < dates.size(); i++) {
            toCreate.add(Lesson.builder()
                    .centerId(centerId)
                    .group(group)
                    .lessonDate(dates.get(i))
                    .moduleNumber(moduleNumber)
                    .lessonOrder(i + 1)
                    .status(LessonStatus.SCHEDULED)
                    .build());
        }
        return lessonRepository.saveAll(toCreate).stream().map(LessonResponse::from).toList();
    }





    /**
     * Darsni ko'chirish, bekor qilib keyingi darslarni surish (SHIFT) yoki bekor qilish (faqat ADMIN).
     */
    @Transactional
    public List<LessonResponse> reschedule(Long lessonId, RescheduleLessonRequest request) {
        Long centerId = tenantScope.requireCenterId();
        Lesson target = requireVisible(lessonId, null);
        StudyGroup group = target.getGroup();
        if (target.getStatus() == LessonStatus.COMPLETED) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Yakunlangan darsni ko'chirib yoki bekor qilib bo'lmaydi");
        }

        if (request.mode() == RescheduleMode.CANCEL) {
            target.setStatus(LessonStatus.CANCELLED);
            lessonRepository.save(target);
            return listModuleResponses(group.getId(), target.getModuleNumber());
        }

        if (request.mode() == RescheduleMode.MOVE_DATE) {
            LocalDate newDate = request.newDate();
            if (newDate == null) {
                throw new AppException(ErrorCode.VALIDATION_ERROR, "Yangi sana ko'rsatilishi shart");
            }
            validateGroupDateRange(group, newDate);
            if (!newDate.equals(target.getLessonDate())
                    && lessonRepository.existsByGroup_IdAndLessonDate(group.getId(), newDate)) {
                throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu sanada guruhda boshqa dars mavjud");
            }
            target.setLessonDate(newDate);
            if (target.getStatus() == LessonStatus.CANCELLED) {
                target.setStatus(LessonStatus.SCHEDULED);
            }
            lessonRepository.save(target);
            return listModuleResponses(group.getId(), target.getModuleNumber());
        }

        // SHIFT rejimi: shu dars va shu moduldagi keyingi barcha rejalashtirilgan darslarni keyingi jadval kuniga suradi
        Set<DayOfWeek> lessonDays = extractLessonDays(group);
        List<Lesson> moduleLessons = lessonRepository
                .findByGroup_IdAndModuleNumberOrderByLessonOrderAscLessonDateAsc(group.getId(), target.getModuleNumber());
        List<Lesson> toShift = moduleLessons.stream()
                .filter(l -> l.getId().equals(target.getId())
                        || (!l.getLessonDate().isBefore(target.getLessonDate()) && l.getStatus() == LessonStatus.SCHEDULED))
                .sorted(java.util.Comparator.comparing(Lesson::getLessonDate))
                .toList();

        Set<LocalDate> occupied = new HashSet<>(lessonRepository.findLessonDatesFrom(group.getId(), target.getLessonDate()));
        for (Lesson l : toShift) {
            occupied.remove(l.getLessonDate());
        }
        LocalDate scanStart = target.getLessonDate().plusDays(1);
        Set<LocalDate> holidays = holidayService.findHolidayDatesFrom(centerId, scanStart);
        List<LocalDate> shiftedDates = pickNextValidDates(
                scanStart, group.getEndDate(), lessonDays, holidays, occupied, toShift.size());
        if (shiftedDates.size() < toShift.size()) {
            throw new BusinessRuleException(ErrorCode.CONFLICT,
                    "Guruh tugash sanasigacha barcha darslarni surish uchun bo'sh jadval kuni yetarli emas");
        }

        // Noyob (group_id, lesson_date) cheklovi buzilmasligi uchun teskari tartibda yangilab flush qilamiz
        for (int i = toShift.size() - 1; i >= 0; i--) {
            Lesson lessonToMove = toShift.get(i);
            lessonToMove.setLessonDate(shiftedDates.get(i));
            lessonToMove.setStatus(LessonStatus.SCHEDULED);
            lessonRepository.saveAndFlush(lessonToMove);
        }
        return listModuleResponses(group.getId(), target.getModuleNumber());
    }

    /** Darsni yakunlangan (COMPLETED) holatiga o'tkazadi */
    @Transactional
    public LessonResponse complete(Long lessonId, Long restrictToTeacherId) {
        Lesson lesson = requireVisible(lessonId, restrictToTeacherId);
        if (lesson.getStatus() == LessonStatus.CANCELLED) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bekor qilingan darsni yakunlab bo'lmaydi");
        }
        lesson.setStatus(LessonStatus.COMPLETED);
        return LessonResponse.from(lessonRepository.save(lesson));
    }

    /** Dars mavzusini yangilaydi */
    @Transactional
    public LessonResponse updateTopic(Long lessonId, UpdateLessonRequest request, Long restrictToTeacherId) {
        Lesson lesson = requireVisible(lessonId, restrictToTeacherId);
        lesson.setTopic(request.topic() != null ? request.topic().trim() : null);
        return LessonResponse.from(lessonRepository.save(lesson));
    }

    /** Guruhning barcha darslarini modul va tartib bo'yicha qaytaradi (matrix jadval uchun) */
    @Transactional(readOnly = true)
    public List<Lesson> findAllOrdered(Long groupId) {
        return lessonRepository.findByGroup_IdOrderByModuleNumberAscLessonOrderAscLessonDateAsc(groupId);
    }

    private List<LessonResponse> listModuleResponses(Long groupId, int moduleNumber) {
        return lessonRepository.findByGroup_IdAndModuleNumberOrderByLessonOrderAscLessonDateAsc(groupId, moduleNumber)
                .stream()
                .map(LessonResponse::from)
                .toList();
    }

    private Set<DayOfWeek> extractLessonDays(StudyGroup group) {
        Set<DayOfWeek> days = group.getSchedule().stream()
                .map(ScheduleSlot::getDayOfWeek)
                .collect(Collectors.toCollection(() -> EnumSet.noneOf(DayOfWeek.class)));
        if (days.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Guruhning dars jadvali bo'sh");
        }
        return days;
    }

    private void validateGroupDateRange(StudyGroup group, LocalDate date) {
        if (date.isBefore(group.getStartDate())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Dars sanasi guruh boshlanish sanasidan oldin bo'lishi mumkin emas");
        }
        if (group.getEndDate() != null && date.isAfter(group.getEndDate())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Dars sanasi guruh tugash sanasidan keyin bo'lishi mumkin emas");
        }
    }

    private List<LocalDate> pickNextValidDates(LocalDate start, LocalDate endDate, Set<DayOfWeek> lessonDays,
                                               Set<LocalDate> holidays, Set<LocalDate> occupiedDates, int count) {
        List<LocalDate> result = new ArrayList<>(count);
        LocalDate maxScan = start.plusDays(730);
        if (endDate != null && endDate.isBefore(maxScan)) {
            maxScan = endDate;
        }
        for (LocalDate d = start; !d.isAfter(maxScan) && result.size() < count; d = d.plusDays(1)) {
            if (lessonDays.contains(d.getDayOfWeek()) && !holidays.contains(d) && !occupiedDates.contains(d)) {
                result.add(d);
            }
        }
        return result;
    }

    /** Boshqa modullar uchun: darsni topadi; o'qituvchi so'rasa faqat o'z guruhi darsini ko'radi (aks holda 404) */
    @Transactional(readOnly = true)
    public Lesson requireVisible(Long lessonId, Long restrictToTeacherId) {
        Lesson lesson = lessonRepository.findByIdAndCenterId(lessonId, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Dars", lessonId));
        if (restrictToTeacherId != null && !lesson.getGroup().getTeacher().getId().equals(restrictToTeacherId)) {
            throw new ResourceNotFoundException("Dars", lessonId);
        }
        return lesson;
    }
}