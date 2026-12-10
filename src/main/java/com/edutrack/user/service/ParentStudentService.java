package com.edutrack.user.service;

import com.edutrack.center.domain.Feature;
import com.edutrack.center.service.CenterFeatureService;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.user.domain.ParentStudent;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.repository.ParentStudentRepository;
import com.edutrack.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Ota-ona va o'quvchini bog'lash. Barcha amallar faqat joriy markaz ichida. */
@Service
@RequiredArgsConstructor
public class ParentStudentService {

    /** Bog'lanishlar ombori */
    private final ParentStudentRepository parentStudentRepository;

    /** Foydalanuvchilar ombori */
    private final UserRepository userRepository;

    /** Markaz modullari servisi (PARENT_PORTAL yoqilganini tekshirish uchun) */
    private final CenterFeatureService centerFeatureService;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Ota-onani o'quvchiga bog'laydi */
    @Transactional
    public void link(Long studentId, Long parentId) {
        Long centerId = tenantScope.requireCenterId();
        User student = findWithRole(studentId, centerId, Role.STUDENT);
        User parent = findWithRole(parentId, centerId, Role.PARENT);
        if (parentStudentRepository.existsByParent_IdAndStudent_Id(parentId, studentId)) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu ota-ona va o'quvchi allaqachon bog'langan");
        }
        parentStudentRepository.save(ParentStudent.builder()
                .centerId(centerId)
                .parent(parent)
                .student(student)
                .build());
    }

    /** Ota-ona va o'quvchi bog'lanishini olib tashlaydi */
    @Transactional
    public void unlink(Long studentId, Long parentId) {
        Long centerId = tenantScope.requireCenterId();
        ParentStudent link = parentStudentRepository
                .findByParent_IdAndStudent_IdAndCenterId(parentId, studentId, centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Bog'lanish", studentId + "/" + parentId));
        parentStudentRepository.delete(link);
    }

    /** O'quvchining ota-onalari ro'yxati */
    @Transactional(readOnly = true)
    public List<UserResponse> listParents(Long studentId) {
        Long centerId = tenantScope.requireCenterId();
        // Avval o'quvchi shu markazda borligini tekshiramiz (boshqa markaz bo'lsa 404)
        findWithRole(studentId, centerId, Role.STUDENT);
        return parentStudentRepository.findParentsOfStudent(studentId, centerId).stream()
                .map(UserResponse::from)
                .toList();
    }

    /** Ota-onaning farzandlari ro'yxati (PARENT_PORTAL yoqilgan bo'lsa) */
    @Transactional(readOnly = true)
    public List<UserResponse> listChildren(Long parentId) {
        Long centerId = tenantScope.requireCenterId();
        if (!centerFeatureService.getEnabledFeatures(centerId).contains(Feature.PARENT_PORTAL)) {
            throw new AppException(ErrorCode.FEATURE_DISABLED, "Ota-ona kabineti markazingiz uchun yoqilmagan");
        }
        return parentStudentRepository.findChildrenOfParent(parentId, centerId).stream()
                .map(UserResponse::from)
                .toList();
    }

    /** Foydalanuvchini markaz ichidan topadi va roli kutilgan rolga mosligini tekshiradi */
    private User findWithRole(Long id, Long centerId, Role expectedRole) {
        User user = userRepository.findByIdAndCenter_IdAndDeletedFalse(id, centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Foydalanuvchi", id));
        if (user.getRole() != expectedRole) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Foydalanuvchi (id=" + id + ") roli " + expectedRole + " bo'lishi kerak");
        }
        return user;
    }

    /** Ota-ona shu o'quvchiga bog'langanmi (davomat/baho ko'rish huquqi uchun) */
    @Transactional(readOnly = true)
    public boolean isLinked(Long parentId, Long studentId) {
        return parentStudentRepository.existsByParent_IdAndStudent_Id(parentId, studentId);
    }
}