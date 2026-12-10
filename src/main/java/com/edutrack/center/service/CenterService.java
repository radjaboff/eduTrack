package com.edutrack.center.service;

import com.edutrack.center.domain.Center;
import com.edutrack.center.domain.CenterStatus;
import com.edutrack.center.dto.CenterResponse;
import com.edutrack.center.dto.CreateCenterRequest;
import com.edutrack.center.dto.FeatureStateResponse;
import com.edutrack.center.dto.UpdateCenterRequest;
import com.edutrack.center.dto.UpdateFeaturesRequest;
import com.edutrack.center.repository.CenterRepository;
import com.edutrack.center.repository.CenterSpecifications;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import com.edutrack.common.response.PageResponse;
import com.edutrack.user.domain.Role;
import com.edutrack.user.domain.User;
import com.edutrack.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/** Markazlarni boshqarish (faqat SUPER_ADMIN uchun). */
@Service
@RequiredArgsConstructor
public class CenterService {

    /** Markazlar ombori */
    private final CenterRepository centerRepository;

    /** Foydalanuvchilar ombori (markaz adminini yaratish uchun) */
    private final UserRepository userRepository;

    /** Parolni shifrlash uchun */
    private final PasswordEncoder passwordEncoder;

    /** Markaz sozlamalari servisi */
    private final CenterSettingsService settingsService;

    /** Markaz modullari servisi */
    private final CenterFeatureService featureService;

    /** Yangi markaz, uning standart sozlamalari, modullari va birinchi ADMIN'ini bitta tranzaksiyada yaratadi */
    @Transactional
    public CenterResponse create(CreateCenterRequest request) {
        if (userRepository.existsByPhoneAndDeletedFalse(request.adminPhone())) {
            throw new BusinessRuleException(ErrorCode.CONFLICT, "Bu telefon raqami allaqachon ro'yxatdan o'tgan");
        }
        Center center = centerRepository.save(Center.builder()
                .name(request.name())
                .address(request.address())
                .phone(request.phone())
                .build());
        settingsService.createDefaults(center.getId());
        featureService.createDefaults(center.getId());
        User admin = User.builder()
                .center(center)
                .firstName(request.adminFirstName())
                .lastName(request.adminLastName())
                .phone(request.adminPhone())
                .passwordHash(passwordEncoder.encode(request.adminPassword()))
                .role(Role.ADMIN)
                .build();
        userRepository.save(admin);
        return CenterResponse.from(center);
    }

    /** Markazlar ro'yxati: nom bo'yicha qidiruv, holat bo'yicha filtr, sahifalash */
    @Transactional(readOnly = true)
    public PageResponse<CenterResponse> list(String search, CenterStatus status, Pageable pageable) {
        // Boshlang'ich shart: hamma markazlar; keyin berilgan filtrlar qo'shiladi
        Specification<Center> spec = (root, query, cb) -> cb.conjunction();
        if (search != null && !search.isBlank()) {
            spec = spec.and(CenterSpecifications.nameContains(search.trim()));
        }
        if (status != null) {
            spec = spec.and(CenterSpecifications.hasStatus(status));
        }
        Page<CenterResponse> page = centerRepository.findAll(spec, pageable).map(CenterResponse::from);
        return PageResponse.from(page);
    }

    /** Bitta markazni id bo'yicha qaytaradi */
    @Transactional(readOnly = true)
    public CenterResponse getById(Long id) {
        return CenterResponse.from(findOrThrow(id));
    }

    /** Markaz ma'lumotlarini yangilaydi */
    @Transactional
    public CenterResponse update(Long id, UpdateCenterRequest request) {
        Center center = findOrThrow(id);
        center.setName(request.name());
        center.setAddress(request.address());
        center.setPhone(request.phone());
        return CenterResponse.from(center);
    }

    /** Markaz holatini o'zgartiradi (ACTIVE yoki SUSPENDED) */
    @Transactional
    public CenterResponse updateStatus(Long id, CenterStatus status) {
        Center center = findOrThrow(id);
        center.setStatus(status);
        return CenterResponse.from(center);
    }

    /** Markazning modullar holatini qaytaradi (SUPER_ADMIN uchun) */
    @Transactional(readOnly = true)
    public List<FeatureStateResponse> getFeatures(Long id) {
        findOrThrow(id);
        return featureService.getFeatureStates(id);
    }

    /** Markazning modullarini yoqadi/o'chiradi (SUPER_ADMIN uchun) */
    @Transactional
    public List<FeatureStateResponse> updateFeatures(Long id, UpdateFeaturesRequest request) {
        findOrThrow(id);
        return featureService.updateFeatures(id, request.features());
    }

    /** Markazni topadi, yo'q bo'lsa 404 xatosini tashlaydi */
    private Center findOrThrow(Long id) {
        return centerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Markaz", id));
    }

    /** Barcha markazlar soni (platforma statistikasi uchun) */
    @Transactional(readOnly = true)
    public long countAll() {
        return centerRepository.count();
    }

    /** Berilgan holatdagi markazlar soni */
    @Transactional(readOnly = true)
    public long countByStatus(CenterStatus status) {
        return centerRepository.countByStatus(status);
    }
}