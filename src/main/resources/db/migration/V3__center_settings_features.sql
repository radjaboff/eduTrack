-- Markaz sozlamalari: har markazga bitta qator
CREATE TABLE center_settings (
                                 id                      BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki (har markazda faqat bitta sozlama qatori)
                                 center_id               BIGINT        NOT NULL UNIQUE REFERENCES centers (id) ON DELETE CASCADE,
    -- To'lov turi: MONTHLY (oylik), PER_LESSON (darsbay), PER_COURSE (kurs uchun bir martalik)
                                 payment_model           VARCHAR(20)   NOT NULL DEFAULT 'MONTHLY',
    -- O'qituvchi oyligi modeli: PERCENT (foiz) yoki FIXED (qat'iy)
                                 teacher_salary_model    VARCHAR(20)   NOT NULL DEFAULT 'PERCENT',
    -- Bitta dars davomiyligi (daqiqada)
                                 lesson_duration_minutes INT           NOT NULL DEFAULT 90,
    -- Valyuta kodi (masalan UZS)
                                 currency                VARCHAR(3)    NOT NULL DEFAULT 'UZS',
    -- Davomat foizida "kech qoldi" ning vazni (0.00 - 1.00)
                                 late_weight             NUMERIC(3, 2) NOT NULL DEFAULT 0.50,
                                 created_at              TIMESTAMPTZ   NOT NULL DEFAULT now(),
                                 updated_at              TIMESTAMPTZ   NOT NULL DEFAULT now()
);

-- Markaz modullari (feature flag): qaysi modul yoqilgan yoki o'chirilgan
CREATE TABLE center_features (
                                 id          BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki
                                 center_id   BIGINT      NOT NULL REFERENCES centers (id) ON DELETE CASCADE,
    -- Modul nomi (Feature enum qiymati)
                                 feature     VARCHAR(40) NOT NULL,
    -- Yoqilganmi
                                 enabled     BOOLEAN     NOT NULL DEFAULT TRUE,
                                 created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
                                 updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bir markazda bitta modul faqat bir marta bo'ladi
                                 CONSTRAINT uq_center_feature UNIQUE (center_id, feature)
);