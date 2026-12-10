package com.edutrack.common.response;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Sahifalangan ro'yxatlar uchun yagona format (Spring'ning Page obyektini sodda JSON'ga aylantiradi).
 *
 * @param <T> ro'yxat elementi turi
 */
@Getter
@AllArgsConstructor(access = AccessLevel.PRIVATE)
public class PageResponse<T> {

    /** Joriy sahifadagi elementlar */
    private final List<T> content;

    /** Joriy sahifa raqami (0 dan boshlanadi) */
    private final int page;

    /** Sahifadagi elementlar soni (so'ralgan o'lcham) */
    private final int size;

    /** Barcha sahifalardagi jami elementlar soni */
    private final long totalElements;

    /** Jami sahifalar soni */
    private final int totalPages;

    /** Spring Data'ning Page obyektidan PageResponse yaratadi */
    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages()
        );
    }
}