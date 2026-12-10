package com.edutrack.material.domain;

import com.edutrack.common.entity.BaseEntity;
import com.edutrack.group.domain.StudyGroup;
import com.edutrack.user.domain.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Guruhga yuklangan dars materiali (fayl). */
@Entity
@Table(name = "materials")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Material extends BaseEntity {

    /** Material qaysi markazga tegishli */
    @Column(name = "center_id", nullable = false)
    private Long centerId;

    /** Qaysi guruhga yuklangan */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private StudyGroup group;

    /** Sarlavha */
    @Column(nullable = false, length = 200)
    private String title;

    /** Tavsif (ixtiyoriy) */
    @Column(length = 1000)
    private String description;

    /** Saqlangan fayl kaliti */
    @Column(name = "file_key", nullable = false, length = 255)
    private String fileKey;

    /** Faylning asl nomi */
    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    /** Fayl hajmi (bayt) */
    @Column(name = "file_size", nullable = false)
    private long fileSize;

    /** Yuklagan o'qituvchi */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "uploaded_by", nullable = false)
    private User uploadedBy;
}