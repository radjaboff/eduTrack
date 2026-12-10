-- Darslar: guruhning aniq sanadagi bitta darsi
CREATE TABLE lessons (
                         id          BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki (tenant ustuni)
                         center_id   BIGINT      NOT NULL REFERENCES centers (id),
    -- Qaysi guruhning darsi
                         group_id    BIGINT      NOT NULL REFERENCES study_groups (id),
    -- Dars sanasi
                         lesson_date DATE        NOT NULL,
    -- Dars mavzusi (ixtiyoriy)
                         topic       VARCHAR(255),
                         created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
                         updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bir guruhda bir sanaga bitta dars
                         CONSTRAINT uq_lesson_group_date UNIQUE (group_id, lesson_date)
);

CREATE INDEX idx_lessons_center ON lessons (center_id);

-- Davomat: o'quvchining aniq darsdagi holati
CREATE TABLE attendance (
                            id         BIGSERIAL PRIMARY KEY,
                            center_id  BIGINT      NOT NULL REFERENCES centers (id),
    -- Qaysi dars; dars o'chsa davomat ham o'chadi
                            lesson_id  BIGINT      NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
    -- Qaysi o'quvchi
                            student_id BIGINT      NOT NULL REFERENCES users (id),
    -- Holat: PRESENT (bor), ABSENT (yo'q), LATE (kech qoldi)
                            status     VARCHAR(10) NOT NULL,
    -- Izoh (ixtiyoriy)
                            note       VARCHAR(255),
    -- Kim belgilagan (o'qituvchi)
                            marked_by  BIGINT REFERENCES users (id),
                            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bir darsda bir o'quvchiga bitta yozuv
                            CONSTRAINT uq_attendance_lesson_student UNIQUE (lesson_id, student_id)
);

CREATE INDEX idx_attendance_student ON attendance (student_id);
CREATE INDEX idx_attendance_center ON attendance (center_id);