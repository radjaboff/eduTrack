package com.edutrack.center.feature;

import com.edutrack.center.domain.Feature;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Controller yoki uning metodiga qo'yiladi: modul markazda o'chirilgan bo'lsa 403 FEATURE_DISABLED qaytadi.
 * Misol: @RequiresFeature(Feature.MATERIALS)
 */
@Documented
@Target({ElementType.TYPE, ElementType.METHOD})
@Retention(RetentionPolicy.RUNTIME)
public @interface RequiresFeature {

    /** Talab qilinadigan modul */
    Feature value();
}