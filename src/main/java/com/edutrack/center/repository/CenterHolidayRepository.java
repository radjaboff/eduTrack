package com.edutrack.center.repository;

import com.edutrack.center.domain.CenterHoliday;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Markaz bayram kunlari bilan bazada ishlash. */
public interface CenterHolidayRepository extends JpaRepository<CenterHoliday, Long> {

    /** Markazning barcha bayram kunlari (sana bo'yicha tartiblangan) */
    List<CenterHoliday> findAllByCenterIdOrderByHolidayDateAsc(Long centerId);

    /** Shu markazda berilgan sana bayram sifatida kiritilganmi */
    boolean existsByCenterIdAndHolidayDate(Long centerId, LocalDate holidayDate);

    /** Faqat joriy markaz ichidan ID bo'yicha topish */
    Optional<CenterHoliday> findByIdAndCenterId(Long id, Long centerId);

    /** Berilgan sanadan boshlab barcha bayram sanalari */
    @Query("select h.holidayDate from CenterHoliday h where h.centerId = :centerId and h.holidayDate >= :fromDate")
    List<LocalDate> findHolidayDatesFrom(@Param("centerId") Long centerId, @Param("fromDate") LocalDate fromDate);
}
