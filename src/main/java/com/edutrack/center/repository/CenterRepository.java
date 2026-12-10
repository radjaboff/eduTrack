package com.edutrack.center.repository;

import com.edutrack.center.domain.Center;
import com.edutrack.center.domain.CenterStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

/** Markazlar bilan bazada ishlash; JpaSpecificationExecutor dinamik filtr (qidiruv) uchun. */
public interface CenterRepository extends JpaRepository<Center, Long>, JpaSpecificationExecutor<Center> {

    /** Berilgan holatdagi markazlar soni */
    long countByStatus(CenterStatus status);
}