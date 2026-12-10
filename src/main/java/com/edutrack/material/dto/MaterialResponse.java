package com.edutrack.material.dto;

import com.edutrack.material.domain.Material;

import java.time.Instant;

/**
 * Material haqida javob.
 *
 * @param id          id
 * @param groupId     guruh id'si
 * @param title       sarlavha
 * @param description tavsif
 * @param fileName    faylning asl nomi
 * @param fileSize    fayl hajmi (bayt)
 * @param uploadedBy  yuklagan o'qituvchi (id va to'liq ism)
 * @param createdAt   yuklangan vaqt
 */
public record MaterialResponse(Long id, Long groupId, String title, String description, String fileName,
                               long fileSize, UserRef uploadedBy, Instant createdAt) {

    /** Yuklagan o'qituvchining qisqa ma'lumoti. */
    public record UserRef(Long id, String fullName) {
    }

    /** Entity'dan javob obyektini yaratadi (tranzaksiya ichida chaqirilishi kerak) */
    public static MaterialResponse from(Material m) {
        return new MaterialResponse(m.getId(), m.getGroup().getId(), m.getTitle(), m.getDescription(),
                m.getFileName(), m.getFileSize(),
                new UserRef(m.getUploadedBy().getId(),
                        m.getUploadedBy().getFirstName() + " " + m.getUploadedBy().getLastName()),
                m.getCreatedAt());
    }
}