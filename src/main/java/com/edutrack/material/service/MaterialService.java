package com.edutrack.material.service;

import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.group.service.GroupAccessPolicy;
import com.edutrack.material.domain.Material;
import com.edutrack.material.dto.MaterialResponse;
import com.edutrack.material.repository.MaterialRepository;
import com.edutrack.storage.FileDownload;
import com.edutrack.storage.FileStorage;
import com.edutrack.storage.FileUploadService;
import com.edutrack.storage.StoredFile;
import com.edutrack.storage.UploadPolicy;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.Set;

/** Dars materiallarini yuklash, ko'rish, yuklab olish va o'chirish. */
@Service
@RequiredArgsConstructor
public class MaterialService {

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "title", "createdAt");

    /** Sarlavhaning eng katta uzunligi */
    private static final int MAX_TITLE_LENGTH = 200;

    /** Tavsifning eng katta uzunligi */
    private static final int MAX_DESCRIPTION_LENGTH = 1000;

    /** Materiallar ombori */
    private final MaterialRepository materialRepository;

    /** Guruhga kirish huquqini tekshiruvchi umumiy siyosat */
    private final GroupAccessPolicy groupAccessPolicy;

    /** Foydalanuvchilar servisi (yuklovchi o'qituvchini tekshirish uchun) */
    private final UserService userService;

    /** Faylni tekshirib saqlovchi servis */
    private final FileUploadService fileUploadService;

    /** Fayl saqlash qatlami (yuklab olish uchun) */
    private final FileStorage fileStorage;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Guruhga material yuklaydi (faqat guruhning o'z o'qituvchisi) */
    @Transactional
    public MaterialResponse upload(Long groupId, String title, String description, MultipartFile file,
                                   Long teacherId) {
        Long centerId = tenantScope.requireCenterId();
        StudyGroup group = groupAccessPolicy.requireAccess(groupId, Role.TEACHER, teacherId);
        // Matnlarni faylni saqlashdan OLDIN tekshiramiz (xato bo'lsa yetim fayl qolmaydi)
        String cleanTitle = title == null ? "" : title.trim();
        if (cleanTitle.isEmpty() || cleanTitle.length() > MAX_TITLE_LENGTH) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Sarlavha kiritilishi va " + MAX_TITLE_LENGTH + " belgidan oshmasligi shart");
        }
        String cleanDescription = description == null || description.isBlank() ? null : description.trim();
        if (cleanDescription != null && cleanDescription.length() > MAX_DESCRIPTION_LENGTH) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Tavsif " + MAX_DESCRIPTION_LENGTH + " belgidan oshmasligi kerak");
        }
        User teacher = userService.requireActiveInCenterWithRole(teacherId, Role.TEACHER);
        StoredFile stored = fileUploadService.save(file, "center-" + centerId + "/materials",
                UploadPolicy.DOCUMENT_EXTENSIONS, UploadPolicy.MATERIAL_MAX_BYTES);
        // Tranzaksiya bekor bo'lsa saqlangan fayl o'chiriladi
        fileUploadService.deleteOnRollback(stored.key());
        Material material = Material.builder()
                .centerId(centerId)
                .group(group)
                .title(cleanTitle)
                .description(cleanDescription)
                .fileKey(stored.key())
                .fileName(stored.originalName())
                .fileSize(stored.size())
                .uploadedBy(teacher)
                .build();
        return MaterialResponse.from(materialRepository.save(material));
    }

    /** Guruh materiallari ro'yxati; ko'ruvchining guruhga huquqi tekshiriladi */
    @Transactional(readOnly = true)
    public PageResponse<MaterialResponse> list(Long groupId, Role viewerRole, Long viewerId, Pageable pageable) {
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        groupAccessPolicy.requireAccess(groupId, viewerRole, viewerId);
        Page<MaterialResponse> page = materialRepository
                .findByGroup_IdAndCenterId(groupId, tenantScope.requireCenterId(), pageable)
                .map(MaterialResponse::from);
        return PageResponse.from(page);
    }

    /** Material faylini yuklab olish uchun qaytaradi (guruhga huquqi bor foydalanuvchi) */
    @Transactional(readOnly = true)
    public FileDownload download(Long materialId, Role viewerRole, Long viewerId) {
        Material material = findInCenter(materialId);
        groupAccessPolicy.requireAccess(material.getGroup().getId(), viewerRole, viewerId);
        return new FileDownload(fileStorage.load(material.getFileKey()), material.getFileName());
    }

    /** Materialni o'chiradi: ADMIN, yuklagan o'qituvchi yoki guruhning hozirgi o'qituvchisi. Fayl commit'dan keyin o'chadi */
    @Transactional
    public void delete(Long materialId, Role viewerRole, Long viewerId) {
        Material material = findInCenter(materialId);
        boolean allowed = viewerRole == Role.ADMIN
                || (viewerRole == Role.TEACHER
                && (material.getUploadedBy().getId().equals(viewerId)
                || material.getGroup().getTeacher().getId().equals(viewerId)));
        if (!allowed) {
            throw new ResourceNotFoundException("Material", materialId);
        }
        materialRepository.delete(material);
        fileUploadService.deleteAfterCommit(material.getFileKey());
    }

    /** Materialni faqat joriy markaz ichidan topadi, yo'q bo'lsa 404 tashlaydi */
    private Material findInCenter(Long id) {
        return materialRepository.findByIdAndCenterId(id, tenantScope.requireCenterId())
                .orElseThrow(() -> new ResourceNotFoundException("Material", id));
    }
}