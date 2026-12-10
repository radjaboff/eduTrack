-- Modul tizimi, dars holati/tartibi va markaz bayram (dam olish) kunlari
ALTER TABLE study_groups
    ADD COLUMN lessons_per_module INT NOT NULL DEFAULT 12 CHECK (lessons_per_module > 0);

ALTER TABLE lessons
    ADD COLUMN module_number INT         NOT NULL DEFAULT 1 CHECK (module_number > 0),
    ADD COLUMN lesson_order  INT         CHECK (lesson_order IS NULL OR lesson_order > 0),
    ADD COLUMN status        VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED'
        CHECK (status IN ('SCHEDULED', 'COMPLETED', 'CANCELLED'));

CREATE INDEX idx_lessons_group_module ON lessons (group_id, module_number, lesson_date);

-- Markazning dam olish va bayram kunlari (modul generatsiyasida avtomatik tashlab o'tiladi)
CREATE TABLE center_holidays (
    id           BIGSERIAL PRIMARY KEY,
    center_id    BIGINT       NOT NULL REFERENCES centers (id),
    holiday_date DATE         NOT NULL,
    name         VARCHAR(150) NOT NULL,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT uq_center_holiday_date UNIQUE (center_id, holiday_date)
);

CREATE INDEX idx_center_holidays_center_date ON center_holidays (center_id, holiday_date);
