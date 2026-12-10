package com.edutrack.attendance.service;

import com.edutrack.attendance.domain.Attendance;
import com.edutrack.attendance.domain.AttendanceStatus;
import com.edutrack.attendance.dto.AttendanceMark;
import com.edutrack.attendance.dto.AttendanceMatrixResponse;
import com.edutrack.attendance.dto.LessonAttendanceItem;
import com.edutrack.attendance.dto.MarkAttendanceRequest;
import com.edutrack.attendance.dto.StudentAttendanceResponse;
import com.edutrack.attendance.repository.AttendanceRepository;
import com.edutrack.attendance.repository.AttendanceSpecifications;
import com.edutrack.center.domain.Feature;
import com.edutrack.center.service.CenterFeatureService;
import com.edutrack.center.service.CenterSettingsService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.time.AppTime;
import com.edutrack.enrollment.service.EnrollmentQueryService;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupService;
import com.edutrack.lesson.domain.Lesson;
import com.edutrack.lesson.domain.LessonStatus;
import com.edutrack.lesson.service.LessonService;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.ParentStudentService;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Davomat belgilash va ko'rish. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class AttendanceService {

    /** Davomat yozuvlari ombori */
    private final AttendanceRepository attendanceRepository;

    /** Darslar servisi (dars ko'rinishini tekshirish uchun) */
    private final LessonService lessonService;

    /** Guruhlar servisi (matrix jadvalda guruh va jadval ma'lumotlari uchun) */
    private final GroupService groupService;

    /** Guruhdagi faol o'quvchilarni beruvchi (faqat o'qish) servis */
    private final EnrollmentQueryService enrollmentQueryService;

    /** Foydalanuvchilar servisi (o'quvchini tekshirish uchun) */
    private final UserService userService;

    /** Ota-ona va o'quvchi bog'lanishini tekshiruvchi servis */
    private final ParentStudentService parentStudentService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi umumiy siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** Markaz modullari servisi (PARENT_PORTAL yoqilganini tekshirish uchun) */
    private final CenterFeatureService centerFeatureService;

    /** Markaz sozlamalari servisi ("kech qoldi" vazni uchun) */
    private final CenterSettingsService centerSettingsService;

    /** Davomat foizini hisoblash strategiyasi */
    private final AttendanceCalculator calculator;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /**
     * Darsga davomat belgilaydi (mavjud belgilar yangilanadi). Faqat guruhning o'z o'qituvchisi,
     * faqat guruhning faol o'quvchilari uchun, kelajakdagi dars uchun emas.
     */
    @Transactional
    public List<LessonAttendanceItem> mark(Long lessonId, MarkAttendanceRequest request, Long teacherId) {
        Long centerId = tenantScope.requireCenterId();
        Lesson lesson = lessonService.requireVisible(lessonId, teacherId);
        if (lesson.getLessonDate().isAfter(AppTime.today())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Kelajakdagi dars uchun davomat belgilab bo'lmaydi");
        }
        // Guruhning faol o'quvchilari (id -> o'quvchi)
        Map<Long, User> activeStudents = enrollmentQueryService.findActiveStudents(lesson.getGroup().getId()).stream()
                .collect(Collectors.toMap(User::getId, Function.identity()));
        // Shu darsda allaqachon belgilangan yozuvlar (o'quvchi id -> yozuv)
        Map<Long, Attendance> byStudent = attendanceRepository.findByLessonWithStudent(lessonId).stream()
                .collect(Collectors.toMap(a -> a.getStudent().getId(), Function.identity()));
        // So'rovda bir o'quvchi ikki marta kelmasligini tekshirish uchun
        Set<Long> seen = new HashSet<>();
        List<Attendance> created = new ArrayList<>();
        for (AttendanceMark mark : request.records()) {
            if (!seen.add(mark.studentId())) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "O'quvchi so'rovda takrorlangan: id=" + mark.studentId());
            }
            User student = activeStudents.get(mark.studentId());
            if (student == null) {
                throw new AppException(ErrorCode.VALIDATION_ERROR,
                        "O'quvchi bu guruhda faol emas: id=" + mark.studentId());
            }
            Attendance attendance = byStudent.get(mark.studentId());
            if (attendance == null) {
                attendance = Attendance.builder()
                        .centerId(centerId)
                        .lesson(lesson)
                        .student(student)
                        .build();
                created.add(attendance);
                byStudent.put(mark.studentId(), attendance);
            }
            attendance.setStatus(mark.status());
            attendance.setNote(mark.note());
            attendance.setMarkedById(teacherId);
        }
        attendanceRepository.saveAll(created);
        return buildLessonItems(activeStudents.values(), byStudent.values());
    }

    /** Dars davomati: guruhning faol o'quvchilari (belgilanmaganlar status=null bilan) va belgilanganlar */
    @Transactional(readOnly = true)
    public List<LessonAttendanceItem> getLessonAttendance(Long lessonId, Long restrictToTeacherId) {
        Lesson lesson = lessonService.requireVisible(lessonId, restrictToTeacherId);
        Collection<User> activeStudents = enrollmentQueryService.findActiveStudents(lesson.getGroup().getId());
        List<Attendance> records = attendanceRepository.findByLessonWithStudent(lessonId);
        return buildLessonItems(activeStudents, records);
    }

    /**
     * Guruhning modul bo'yicha matrix davomat jadvalini qaytaradi (o'quvchilar x moduldagi darslar).
     */
    @Transactional(readOnly = true)
    public AttendanceMatrixResponse getGroupMatrix(Long groupId, Integer requestedModule, Long restrictToTeacherId) {
        Long centerId = tenantScope.requireCenterId();
        StudyGroup group = groupService.requireVisible(groupId, restrictToTeacherId);
        List<Lesson> allLessons = lessonService.findAllOrdered(groupId);

        List<Integer> availableModules = allLessons.stream()
                .map(Lesson::getModuleNumber)
                .distinct()
                .sorted()
                .toList();
        if (availableModules.isEmpty()) {
            availableModules = List.of(1);
        }

        int currentModule = requestedModule != null
                ? requestedModule
                : allLessons.stream()
                        .filter(l -> l.getStatus() == LessonStatus.SCHEDULED)
                        .map(Lesson::getModuleNumber)
                        .findFirst()
                        .orElse(availableModules.get(availableModules.size() - 1));

        List<Lesson> moduleLessons = allLessons.stream()
                .filter(l -> l.getModuleNumber() == currentModule)
                .toList();

        Map<java.time.DayOfWeek, ScheduleSlot> slotByDay = group.getSchedule().stream()
                .collect(Collectors.toMap(ScheduleSlot::getDayOfWeek, Function.identity(), (a, b) -> a));

        List<AttendanceMatrixResponse.MatrixLessonDto> lessonDtos = new ArrayList<>(moduleLessons.size());
        for (int i = 0; i < moduleLessons.size(); i++) {
            Lesson l = moduleLessons.get(i);
            ScheduleSlot slot = slotByDay.get(l.getLessonDate().getDayOfWeek());
            lessonDtos.add(new AttendanceMatrixResponse.MatrixLessonDto(
                    l.getId(),
                    l.getModuleNumber(),
                    l.getLessonOrder() != null ? l.getLessonOrder() : i + 1,
                    l.getLessonDate(),
                    l.getTopic(),
                    l.getStatus(),
                    slot != null && slot.getStartTime() != null ? slot.getStartTime().toString() : null,
                    slot != null && slot.getEndTime() != null ? slot.getEndTime().toString() : null
            ));
        }

        List<Long> lessonIds = moduleLessons.stream().map(Lesson::getId).toList();
        List<Attendance> records = lessonIds.isEmpty()
                ? List.of()
                : attendanceRepository.findByLessonIdsWithStudent(lessonIds);

        Map<Long, User> studentsById = new LinkedHashMap<>();
        enrollmentQueryService.findActiveStudents(groupId).stream()
                .sorted(Comparator.comparing(User::getLastName).thenComparing(User::getFirstName))
                .forEach(u -> studentsById.put(u.getId(), u));
        Map<Long, Map<Long, Attendance>> recordsByStudent = new LinkedHashMap<>();
        for (Attendance record : records) {
            User student = record.getStudent();
            studentsById.putIfAbsent(student.getId(), student);
            recordsByStudent
                    .computeIfAbsent(student.getId(), ignored -> new LinkedHashMap<>())
                    .put(record.getLesson().getId(), record);
        }

        BigDecimal lateWeight = centerSettingsService.get(centerId).lateWeight();
        long totalPresent = 0;
        long totalLate = 0;
        long totalAbsent = 0;

        List<AttendanceMatrixResponse.MatrixStudentRowDto> studentRows = new ArrayList<>(studentsById.size());
        for (User student : studentsById.values()) {
            Map<Long, Attendance> studentMap = recordsByStudent.getOrDefault(student.getId(), Map.of());
            Map<Long, AttendanceMatrixResponse.MatrixCellDto> cells = new LinkedHashMap<>();
            long present = 0;
            long late = 0;
            long absent = 0;
            for (Attendance record : studentMap.values()) {
                cells.put(record.getLesson().getId(),
                        new AttendanceMatrixResponse.MatrixCellDto(record.getStatus(), record.getNote()));
                if (record.getStatus() == AttendanceStatus.PRESENT) {
                    present++;
                } else if (record.getStatus() == AttendanceStatus.LATE) {
                    late++;
                } else if (record.getStatus() == AttendanceStatus.ABSENT) {
                    absent++;
                }
            }
            totalPresent += present;
            totalLate += late;
            totalAbsent += absent;
            BigDecimal studentPercent = calculator.percent(present, late, absent, lateWeight);
            studentRows.add(new AttendanceMatrixResponse.MatrixStudentRowDto(
                    student.getId(),
                    fullName(student),
                    student.getPhone(),
                    studentPercent,
                    present,
                    late,
                    absent,
                    cells
            ));
        }

        BigDecimal overallPercent = calculator.percent(totalPresent, totalLate, totalAbsent, lateWeight);
        return new AttendanceMatrixResponse(
                group.getId(),
                group.getName(),
                group.getCourse().getName(),
                fullName(group.getTeacher()),
                group.getLessonsPerModule(),
                availableModules,
                currentModule,
                overallPercent,
                lessonDtos,
                studentRows
        );
    }

    /**
     * O'quvchining davomat hisoboti. Ko'ruvchi huquqi: o'quvchi faqat o'zini, ota-ona faqat farzandini
     * (PARENT_PORTAL yoqilgan bo'lsa), o'qituvchi faqat o'z guruhlaridagi yozuvlarni, admin hammasini ko'radi.
     */
    @Transactional(readOnly = true)
    public StudentAttendanceResponse getStudentAttendance(Long studentId, Long groupId, LocalDate from, LocalDate to,
                                                          Role viewerRole, Long viewerId) {
        Long centerId = tenantScope.requireCenterId();
        if (from != null && to != null && from.isAfter(to)) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Boshlanish sanasi tugash sanasidan keyin bo'lmasligi kerak");
        }
        User student = userService.requireStudentInCenter(studentId);
        Long teacherScope = studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);

        Specification<Attendance> spec = AttendanceSpecifications.inCenter(centerId)
                .and(AttendanceSpecifications.forStudent(studentId));
        if (groupId != null) {
            spec = spec.and(AttendanceSpecifications.inGroup(groupId));
        }
        if (from != null) {
            spec = spec.and(AttendanceSpecifications.lessonDateFrom(from));
        }
        if (to != null) {
            spec = spec.and(AttendanceSpecifications.lessonDateTo(to));
        }
        if (teacherScope != null) {
            spec = spec.and(AttendanceSpecifications.taughtBy(teacherScope));
        }
        List<Attendance> records = attendanceRepository.findAll(spec, Sort.unsorted());

        long present = countByStatus(records, AttendanceStatus.PRESENT);
        long late = countByStatus(records, AttendanceStatus.LATE);
        long absent = countByStatus(records, AttendanceStatus.ABSENT);
        BigDecimal lateWeight = centerSettingsService.get(centerId).lateWeight();
        BigDecimal percent = calculator.percent(present, late, absent, lateWeight);

        List<StudentAttendanceResponse.AttendanceItem> items = records.stream()
                .sorted(Comparator.comparing((Attendance a) -> a.getLesson().getLessonDate()).reversed())
                .map(a -> new StudentAttendanceResponse.AttendanceItem(
                        a.getLesson().getId(), a.getLesson().getLessonDate(),
                        a.getLesson().getGroup().getId(), a.getLesson().getGroup().getName(),
                        a.getStatus(), a.getNote()))
                .toList();
        return new StudentAttendanceResponse(
                new StudentAttendanceResponse.StudentRef(student.getId(), fullName(student)),
                present, late, absent, records.size(), percent, lateWeight, items);
    }

    /** Ko'ruvchining huquqini tekshiradi; o'qituvchi bo'lsa uning id'sini (yozuvlarni cheklash uchun) qaytaradi */
    private Long authorizeViewer(Long centerId, Long studentId, Role viewerRole, Long viewerId) {
        if (viewerRole == Role.STUDENT) {
            if (!viewerId.equals(studentId)) {
                throw new ResourceNotFoundException("O'quvchi", studentId);
            }
            return null;
        }
        if (viewerRole == Role.PARENT) {
            if (!parentStudentService.isLinked(viewerId, studentId)) {
                throw new ResourceNotFoundException("O'quvchi", studentId);
            }
            if (!centerFeatureService.getEnabledFeatures(centerId).contains(Feature.PARENT_PORTAL)) {
                throw new AppException(ErrorCode.FEATURE_DISABLED, "Ota-ona kabineti markazingiz uchun yoqilmagan");
            }
            return null;
        }
        if (viewerRole == Role.TEACHER) {
            return viewerId;
        }
        // ADMIN: cheklov yo'q
        return null;
    }

    /** Yozuvlar orasida berilgan holatdagilar sonini hisoblaydi */
    private long countByStatus(List<Attendance> records, AttendanceStatus status) {
        return records.stream().filter(a -> a.getStatus() == status).count();
    }

    /** Faol o'quvchilar (belgilanmagan holatda) va davomat yozuvlaridan dars ro'yxatini yig'adi */
    private List<LessonAttendanceItem> buildLessonItems(Collection<User> activeStudents,
                                                        Collection<Attendance> records) {
        // Qo'shilish tartibi saqlanadi: avval faol o'quvchilar (familiya bo'yicha), keyin faqat yozuvi borlar
        Map<Long, LessonAttendanceItem> items = new LinkedHashMap<>();
        activeStudents.stream()
                .sorted(Comparator.comparing(User::getLastName).thenComparing(User::getFirstName))
                .forEach(u -> items.put(u.getId(), new LessonAttendanceItem(u.getId(), fullName(u), null, null)));
        for (Attendance record : records) {
            User student = record.getStudent();
            items.put(student.getId(),
                    new LessonAttendanceItem(student.getId(), fullName(student), record.getStatus(), record.getNote()));
        }
        return new ArrayList<>(items.values());
    }

    /** "Ism Familiya" ko'rinishidagi to'liq ism */
    private String fullName(User user) {
        return user.getFirstName() + " " + user.getLastName();
    }
}