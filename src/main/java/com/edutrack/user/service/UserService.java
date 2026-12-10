package com.edutrack.user.service;

import com.edutrack.auth.repository.RefreshTokenRepository;
import com.edutrack.center.domain.Center;
import com.edutrack.center.repository.CenterRepository;
import com.edutrack.common.exception.AppException;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.common.tenant.TenantScope;
import com.edutrack.common.web.SortValidator;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.domain.UserStatus;
import com.edutrack.user.dto.CreateUserRequest;
import com.edutrack.user.dto.ResetPasswordRequest;
import com.edutrack.user.dto.UpdateUserRequest;
import com.edutrack.user.dto.UserResponse;
import com.edutrack.user.repository.UserRepository;
import com.edutrack.user.repository.UserSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collection;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Markaz foydalanuvchilarini boshqarish. Barcha amallar faqat joriy markaz ichida bajariladi. */
@Service
@RequiredArgsConstructor
public class UserService {

    /** ADMIN yarata oladigan rollar (ADMIN va SUPER_ADMIN bu yo'l bilan yaratilmaydi) */
    private static final Set<Role> CREATABLE_ROLES = EnumSet.of(Role.TEACHER, Role.STUDENT, Role.PARENT);

    /** Ro'yxatni saralash mumkin bo'lgan maydonlar (passwordHash kabilar taqiqlanadi) */
    private static final Set<String> SORTABLE_FIELDS =
            Set.of("id", "firstName", "lastName", "phone", "role", "status", "createdAt");

    /** Foydalanuvchilar ombori */
    private final UserRepository userRepository;

    /** Markazlar ombori (yangi foydalanuvchini markazga bog'lash uchun) */
    private final CenterRepository centerRepository;

    /** Refresh tokenlar ombori (bloklash va parol tiklashda tokenlarni bekor qilish uchun) */
    private final RefreshTokenRepository refreshTokenRepository;

    /** Parolni shifrlash uchun */
    private final PasswordEncoder passwordEncoder;

    /** Joriy markaz id'sini beruvchi yordamchi */
    private final TenantScope tenantScope;

    /** Joriy markazda yangi foydalanuvchi yaratadi */
    @Transactional
    public UserResponse create(CreateUserRequest request) {
        Long centerId = tenantScope.requireCenterId();
        if (!CREATABLE_ROLES.contains(request.role())) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Faqat TEACHER, STUDENT yoki PARENT roli yaratish mumkin");
        }
        if (userRepository.existsByPhoneAndDeletedFalse(request.phone())) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu telefon raqami allaqachon ro'yxatdan o'tgan");
        }
        // To'liq markazni yuklamasdan, faqat id bilan havola olamiz
        Center center = centerRepository.getReferenceById(centerId);
        User user = User.builder()
                .center(center)
                .firstName(request.firstName())
                .lastName(request.lastName())
                .phone(request.phone())
                .passwordHash(passwordEncoder.encode(request.password()))
                .role(request.role())
                .build();
        return UserResponse.from(userRepository.save(user));
    }

    /** Joriy markaz foydalanuvchilari: qidiruv, rol/holat filtri, sahifalash va saralash */
    @Transactional(readOnly = true)
    public PageResponse<UserResponse> list(String search, Role role, UserStatus status, Pageable pageable) {
        Long centerId = tenantScope.requireCenterId();
        SortValidator.validate(pageable, SORTABLE_FIELDS);
        // Doim: faqat shu markaz va faqat o'chirilmaganlar; qolgan filtrlar berilsa qo'shiladi
        Specification<User> spec = UserSpecifications.inCenter(centerId).and(UserSpecifications.notDeleted());
        if (search != null && !search.isBlank()) {
            spec = spec.and(UserSpecifications.matchesSearch(search.trim()));
        }
        if (role != null) {
            spec = spec.and(UserSpecifications.hasRole(role));
        }
        if (status != null) {
            spec = spec.and(UserSpecifications.hasStatus(status));
        }
        Page<UserResponse> page = userRepository.findAll(spec, pageable).map(UserResponse::from);
        return PageResponse.from(page);
    }

    /** Bitta foydalanuvchini qaytaradi (boshqa markaznikini 404 deb ko'rsatadi) */
    @Transactional(readOnly = true)
    public UserResponse getById(Long id) {
        return UserResponse.from(findInCenter(id, tenantScope.requireCenterId()));
    }

    /** Foydalanuvchi ma'lumotlarini yangilaydi */
    @Transactional
    public UserResponse update(Long id, UpdateUserRequest request) {
        User user = findInCenter(id, tenantScope.requireCenterId());
        if (userRepository.existsByPhoneAndDeletedFalseAndIdNot(request.phone(), id)) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu telefon raqami allaqachon ro'yxatdan o'tgan");
        }
        user.setFirstName(request.firstName());
        user.setLastName(request.lastName());
        user.setPhone(request.phone());
        return UserResponse.from(user);
    }

    /** Foydalanuvchini bloklaydi yoki faollashtiradi; bloklanganda uning refresh tokenlari bekor qilinadi */
    @Transactional
    public UserResponse updateStatus(Long id, UserStatus status, Long currentUserId) {
        rejectSelfAction(id, currentUserId, "o'z holatingizni o'zgartira olmaysiz");
        User user = findInCenter(id, tenantScope.requireCenterId());
        user.setStatus(status);
        if (status == UserStatus.BLOCKED) {
            refreshTokenRepository.revokeAllByUserId(id);
        }
        return UserResponse.from(user);
    }

    /** Admin foydalanuvchi parolini tiklaydi; eski refresh tokenlar bekor qilinadi */
    @Transactional
    public void resetPassword(Long id, ResetPasswordRequest request) {
        User user = findInCenter(id, tenantScope.requireCenterId());
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        refreshTokenRepository.revokeAllByUserId(id);
    }

    /** Foydalanuvchini o'chiradi (soft delete: yozuv qoladi, lekin tizimda ko'rinmaydi) */
    @Transactional
    public void delete(Long id, Long currentUserId) {
        rejectSelfAction(id, currentUserId, "o'zingizni o'chira olmaysiz");
        User user = findInCenter(id, tenantScope.requireCenterId());
        user.setDeleted(true);
        refreshTokenRepository.revokeAllByUserId(id);
    }

    /** Foydalanuvchini faqat berilgan markaz ichidan topadi, yo'q bo'lsa 404 tashlaydi */
    private User findInCenter(Long id, Long centerId) {
        return userRepository.findByIdAndCenter_IdAndDeletedFalse(id, centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Foydalanuvchi", id));
    }

    /** Admin o'ziga qarshi amal (o'zini bloklash/o'chirish) bajarmasligini ta'minlaydi */
    private void rejectSelfAction(Long targetId, Long currentUserId, String message) {
        if (targetId.equals(currentUserId)) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Siz " + message);
        }
    }

    /** Joriy markazdagi berilgan roldagi foydalanuvchilar soni */
    @Transactional(readOnly = true)
    public long countByRole(Role role) {
        return userRepository.countByCenter_IdAndRoleAndDeletedFalse(tenantScope.requireCenterId(), role);
    }

    /** Barcha o'chirilmagan foydalanuvchilar soni (faqat platforma statistikasi uchun) */
    @Transactional(readOnly = true)
    public long countAll() {
        return userRepository.countByDeletedFalse();
    }


    /** Boshqa modullar uchun: markazdagi FAOL foydalanuvchini topadi va roli kutilgan rolga mosligini tekshiradi */
    @Transactional(readOnly = true)
    public User requireActiveInCenterWithRole(Long id, Role expectedRole) {
        User user = findInCenter(id, tenantScope.requireCenterId());
        if (user.getRole() != expectedRole) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                    "Foydalanuvchi (id=" + id + ") roli " + expectedRole + " bo'lishi kerak");
        }
        if (user.getStatus() != UserStatus.ACTIVE) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Foydalanuvchi bloklangan (id=" + id + ")");
        }
        return user;
    }

    /** Boshqa modullar uchun: markazdagi o'quvchini holatidan qat'i nazar topadi (o'quvchi emas bo'lsa 404) */
    @Transactional(readOnly = true)
    public User requireStudentInCenter(Long id) {
        User user = findInCenter(id, tenantScope.requireCenterId());
        if (user.getRole() != Role.STUDENT) {
            throw new ResourceNotFoundException("O'quvchi", id);
        }
        return user;
    }

    /** Boshqa modullar uchun: berilgan id'lardagi markaz foydalanuvchilarini bitta so'rovda yuklaydi (id -> foydalanuvchi) */
    @Transactional(readOnly = true)
    public Map<Long, User> findInCenterByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
        }
        Long centerId = tenantScope.requireCenterId();
        return userRepository.findAllById(ids).stream()
                .filter(u -> !u.isDeleted() && u.getCenter() != null && u.getCenter().getId().equals(centerId))
                .collect(Collectors.toMap(User::getId, Function.identity()));
    }
}