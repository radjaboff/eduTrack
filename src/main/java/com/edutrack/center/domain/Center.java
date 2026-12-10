package com.edutrack.center.domain;

import com.edutrack.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Setter;

/** O'quv markaz (tenant). Har markazning ma'lumoti bir-biridan ajratiladi. */
@Entity
@Table(name = "centers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Center extends BaseEntity {

    /** Markaz nomi */
    @Column(nullable = false, length = 150)
    private String name;

    /** Manzil (ixtiyoriy) */
    @Column(length = 255)
    private String address;

    /** Telefon (ixtiyoriy) */
    @Column(length = 20)
    private String phone;

    /** Logo fayli manzili (ixtiyoriy) */
    @Column(name = "logo_url", length = 255)
    private String logoUrl;

    /** Markaz holati; standart ACTIVE */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private CenterStatus status = CenterStatus.ACTIVE;
}