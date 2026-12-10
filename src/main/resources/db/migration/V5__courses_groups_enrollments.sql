-- Kurslar: markaz taklif qiladigan yo'nalishlar
CREATE TABLE courses (
                         id              BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki (tenant ustuni)
                         center_id       BIGINT         NOT NULL REFERENCES centers (id),
    -- Kurs nomi
                         name            VARCHAR(150)   NOT NULL,
    -- Tavsif (ixtiyoriy)
                         description     VARCHAR(2000),
    -- Kurs narxi
                         price           NUMERIC(14, 2) NOT NULL CHECK (price >= 0),
    -- Davomiyligi (oyda)
                         duration_months INT            NOT NULL CHECK (duration_months > 0),
    -- Holat: ACTIVE yoki ARCHIVED
                         status          VARCHAR(20)    NOT NULL DEFAULT 'ACTIVE',
                         created_at      TIMESTAMPTZ    NOT NULL DEFAULT now(),
                         updated_at      TIMESTAMPTZ    NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_center ON courses (center_id);

-- Guruhlar (jadval nomi study_groups: "groups" so'zi SQL kalit so'ziga yaqin)
CREATE TABLE study_groups (
                              id           BIGSERIAL PRIMARY KEY,
                              center_id    BIGINT       NOT NULL REFERENCES centers (id),
    -- Qaysi kursga tegishli
                              course_id    BIGINT       NOT NULL REFERENCES courses (id),
    -- Guruh o'qituvchisi
                              teacher_id   BIGINT       NOT NULL REFERENCES users (id),
    -- Guruh nomi
                              name         VARCHAR(100) NOT NULL,
    -- Boshlanish sanasi
                              start_date   DATE         NOT NULL,
    -- Tugash sanasi (ixtiyoriy)
                              end_date     DATE,
    -- Maksimal o'quvchilar soni (sig'im)
                              max_students INT          NOT NULL CHECK (max_students > 0),
    -- Holat: ACTIVE yoki FINISHED
                              status       VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
                              created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
                              updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
                              CONSTRAINT chk_group_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX idx_study_groups_center ON study_groups (center_id);
CREATE INDEX idx_study_groups_course ON study_groups (course_id);
CREATE INDEX idx_study_groups_teacher ON study_groups (teacher_id);

-- Guruh dars jadvali (haftaning kuni va vaqti)
CREATE TABLE group_schedules (
                                 group_id    BIGINT      NOT NULL REFERENCES study_groups (id) ON DELETE CASCADE,
    -- Hafta kuni: MONDAY ... SUNDAY
                                 day_of_week VARCHAR(10) NOT NULL,
                                 start_time  TIME        NOT NULL,
                                 end_time    TIME        NOT NULL
);

CREATE INDEX idx_group_schedules_group ON group_schedules (group_id);

-- Yozilishlar: o'quvchi va guruh o'rtasidagi M:N bog'lanish (tarix saqlanadi)
CREATE TABLE enrollments (
                             id         BIGSERIAL PRIMARY KEY,
                             center_id  BIGINT      NOT NULL REFERENCES centers (id),
                             group_id   BIGINT      NOT NULL REFERENCES study_groups (id),
                             student_id BIGINT      NOT NULL REFERENCES users (id),
    -- Holat: ACTIVE (o'qiyapti) yoki LEFT (chiqqan yoki ko'chirilgan)
                             status     VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    -- Guruhdan chiqqan vaqt
                             left_at    TIMESTAMPTZ,
                             created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
                             updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Bir o'quvchi bir guruhda faqat bitta FAOL yozuvga ega bo'ladi (chiqqanlari tarixda qoladi)
CREATE UNIQUE INDEX uq_enrollment_active ON enrollments (group_id, student_id) WHERE status = 'ACTIVE';
CREATE INDEX idx_enrollments_group_status ON enrollments (group_id, status);
CREATE INDEX idx_enrollments_student ON enrollments (student_id);
CREATE INDEX idx_enrollments_center ON enrollments (center_id);