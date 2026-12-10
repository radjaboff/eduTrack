package com.edutrack.center.domain;

import com.edutrack.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Markaz uchun bitta modulning yoqilgan/o'chirilgan holati. */
@Entity
@Table(name = "center_features")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CenterFeature extends BaseEntity {

    /** Qaysi markazniki */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Modul nomi */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Feature feature;

    /** Modul yoqilganmi */
    @Column(nullable = false)
    private boolean enabled;
}