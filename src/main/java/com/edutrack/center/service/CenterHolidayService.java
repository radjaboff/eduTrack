package com.edutrack.center.service;

import com.edutrack.center.domain.CenterHoliday;
import com.edutrack.center.dto.CreateHolidayRequest;
import com.edutrack.center.dto.HolidayResponse;
import com.edutrack.center.repository.CenterHolidayRepository;
import com.edutrack.common.exception.BusinessRuleException;
import com.edutrack.common.exception.ErrorCode;
import com.edutrack.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Markaz bayram va dam olish kunlarini boshqarish. */
@Service
@RequiredArgsConstructor
public class CenterHolidayService {

    /** Bayram kunlari ombori */
    private final CenterHolidayRepository holidayRepository;

    /** Markazning barcha bayram kunlarini sana tartibida qaytaradi */
    @Transactional(readOnly = true)
    public List<HolidayResponse> list(Long centerId) {
        return holidayRepository.findAllByCenterIdOrderByHolidayDateAsc(centerId).stream()
                .map(HolidayResponse::from)
                .toList();
    }

    /** Berilgan sanadan boshlab barcha bayram sanalari to'plamini qaytaradi */
    @Transactional(readOnly = true)
    public Set<LocalDate> findHolidayDatesFrom(Long centerId, LocalDate fromDate) {
        return new HashSet<>(holidayRepository.findHolidayDatesFrom(centerId, fromDate));
    }

    /** Markazga yangi bayram kuni qo'shadi (bir sanaga takror qo'shilmaydi) */
    @Transactional
    public HolidayResponse create(Long centerId, CreateHolidayRequest request) {
        if (holidayRepository.existsByCenterIdAndHolidayDate(centerId, request.holidayDate())) {
            throw new BusinessRuleException(ErrorCode.CONFLICT,
                    "Bu sanada bayram kuni allaqachon kiritilgan: " + request.holidayDate());
        }
        CenterHoliday holiday = CenterHoliday.builder()
                .centerId(centerId)
                .holidayDate(request.holidayDate())
                .name(request.name().trim())
                .build();
        return HolidayResponse.from(holidayRepository.save(holiday));
    }

    /** Markaz bayram kunini o'chiradi */
    @Transactional
    public void delete(Long centerId, Long holidayId) {
        CenterHoliday holiday = holidayRepository.findByIdAndCenterId(holidayId, centerId)
                .orElseThrow(() -> new ResourceNotFoundException("Bayram kuni", holidayId));
        holidayRepository.delete(holiday);
    }
}
