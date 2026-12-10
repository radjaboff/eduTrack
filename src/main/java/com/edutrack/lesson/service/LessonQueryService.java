package com.edutrack.lesson.service;

import com.edutrack.lesson.repository.GroupLessonDate;
import com.edutrack.lesson.repository.GroupLessonRef;
import com.edutrack.lesson.repository.LessonRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Darslar bo'yicha faqat o'qish amallari (boshqa modullar, masalan to'lovlar, faqat shuni ko'radi). */
@Service
@RequiredArgsConstructor
public class LessonQueryService {

    /** Darslar ombori */
    private final LessonRepository lessonRepository;

    /** Guruhlarning berilgan sanagacha o'tgan dars sanalari (guruh id'si -> sanalar ro'yxati) */
    @Transactional(readOnly = true)
    public Map<Long, List<LocalDate>> lessonDatesByGroups(Collection<Long> groupIds, LocalDate upTo) {
        if (groupIds.isEmpty()) {
            // Bo'sh IN () so'rovi xato beradi
            return Map.of();
        }
        return lessonRepository.findDatesByGroups(groupIds, upTo).stream()
                .collect(Collectors.groupingBy(GroupLessonDate::getGroupId,
                        Collectors.mapping(GroupLessonDate::getLessonDate, Collectors.toList())));
    }



    /** Guruhlarning berilgan sanadagi darslari: guruh id'si -> dars id'si */
    @Transactional(readOnly = true)
    public Map<Long, Long> lessonIdsByGroupsOnDate(Collection<Long> groupIds, LocalDate date) {
        if (groupIds.isEmpty()) {
            return Map.of();
        }
        return lessonRepository.findIdsByGroupsOnDate(groupIds, date).stream()
                .collect(Collectors.toMap(GroupLessonRef::getGroupId, GroupLessonRef::getLessonId));
    }
}