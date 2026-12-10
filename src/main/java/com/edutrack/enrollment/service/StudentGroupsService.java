package com.edutrack.enrollment.service;

import com.edutrack.common.tenant.TenantScope;
import com.edutrack.enrollment.domain.Enrollment;
import com.edutrack.enrollment.domain.EnrollmentStatus;
import com.edutrack.enrollment.dto.StudentGroupResponse;
import com.edutrack.enrollment.repository.EnrollmentRepository;
import com.edutrack.group.domain.ScheduleSlot;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.dto.ScheduleSlotDto;
import com.edutrack.user.domain.Role;
import com.edutrack.user.service.StudentAccessPolicy;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

/** O'quvchining guruhlari: kabinetlar (o'quvchi, ota-ona) va admin/o'qituvchi uchun. */
@Service
@RequiredArgsConstructor
public class StudentGroupsService {

    /** Yozilishlar ombori */
    private final EnrollmentRepository enrollmentRepository;

    /** Foydalanuvchilar servisi (o'quvchini tekshirish uchun) */
    private final UserService userService;

    /** O'quvchi ma'lumotini ko'rish huquqini tekshiruvchi siyosat */
    private final StudentAccessPolicy studentAccessPolicy;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** O'quvchining faol guruhlari; o'qituvchi so'rasa faqat o'zi dars beradigan guruhlar chiqadi */
    @Transactional(readOnly = true)
    public List<StudentGroupResponse> list(Long studentId, Role viewerRole, Long viewerId) {
        Long centerId = tenantScope.requireCenterId();
        userService.requireStudentInCenter(studentId);
        Long teacherScope = studentAccessPolicy.authorize(centerId, studentId, viewerRole, viewerId);
        return enrollmentRepository.findByStudentWithGroup(studentId, centerId, EnrollmentStatus.ACTIVE).stream()
                .filter(e -> teacherScope == null || e.getGroup().getTeacher().getId().equals(teacherScope))
                .map(this::toResponse)
                .toList();
    }

    /** Yozilishdan javob obyektini yasaydi (jadval hafta kuni bo'yicha tartiblanadi) */
    private StudentGroupResponse toResponse(Enrollment enrollment) {
        StudyGroup group = enrollment.getGroup();
        List<ScheduleSlotDto> schedule = group.getSchedule().stream()
                .sorted(Comparator.comparing(ScheduleSlot::getDayOfWeek))
                .map(ScheduleSlotDto::from)
                .toList();
        return new StudentGroupResponse(enrollment.getId(), enrollment.getCreatedAt(),
                new StudentGroupResponse.GroupInfo(group.getId(), group.getName(), group.getCourse().getName(),
                        new StudentGroupResponse.TeacherRef(group.getTeacher().getId(),
                                group.getTeacher().getFirstName() + " " + group.getTeacher().getLastName()),
                        schedule, group.getStartDate(), group.getEndDate(), group.getStatus()));
    }
}