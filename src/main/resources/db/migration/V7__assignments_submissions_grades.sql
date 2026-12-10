-- Vazifalar: o'qituvchi guruhga beradi
CREATE TABLE assignments (
                             id          BIGSERIAL PRIMARY KEY,
                             center_id   BIGINT        NOT NULL REFERENCES centers (id),
                             group_id    BIGINT        NOT NULL REFERENCES study_groups (id),
    -- Vazifa sarlavhasi
                             title       VARCHAR(200)  NOT NULL,
    -- Vazifa tavsifi (ixtiyoriy)
                             description VARCHAR(4000),
    -- Topshirish muddati
                             deadline    TIMESTAMPTZ   NOT NULL,
    -- Eng yuqori ball
                             max_score   NUMERIC(6, 2) NOT NULL CHECK (max_score > 0),
    -- O'rtacha bahoda shu vazifaning vazni
                             weight      NUMERIC(4, 2) NOT NULL DEFAULT 1.00 CHECK (weight > 0),
    -- Vazifani bergan o'qituvchi
                             created_by  BIGINT REFERENCES users (id),
                             created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
                             updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_assignments_center ON assignments (center_id);
CREATE INDEX idx_assignments_group ON assignments (group_id);

-- Topshirishlar: o'quvchining vazifaga javobi (matn va/yoki fayl)
CREATE TABLE submissions (
                             id            BIGSERIAL PRIMARY KEY,
                             center_id     BIGINT      NOT NULL REFERENCES centers (id),
    -- Vazifa o'chsa topshirishlar ham o'chadi
                             assignment_id BIGINT      NOT NULL REFERENCES assignments (id) ON DELETE CASCADE,
                             student_id    BIGINT      NOT NULL REFERENCES users (id),
    -- Matnli javob (ixtiyoriy)
                             text_answer   VARCHAR(4000),
    -- Saqlangan fayl kaliti (ixtiyoriy)
                             file_key      VARCHAR(255),
    -- Faylning asl nomi
                             file_name     VARCHAR(255),
    -- Fayl hajmi (bayt)
                             file_size     BIGINT,
    -- Muddatdan keyin topshirilganmi
                             late          BOOLEAN     NOT NULL DEFAULT FALSE,
    -- Baholanganmi
                             graded        BOOLEAN     NOT NULL DEFAULT FALSE,
    -- Oxirgi topshirilgan vaqt
                             submitted_at  TIMESTAMPTZ NOT NULL,
                             created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
                             updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bir o'quvchi bir vazifaga bitta topshirish
                             CONSTRAINT uq_submission_assignment_student UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_submissions_center ON submissions (center_id);
CREATE INDEX idx_submissions_student ON submissions (student_id);

-- Baholar: vazifa yoki imtihon uchun (ball, maksimum va vazn nusxa sifatida saqlanadi)
CREATE TABLE grades (
                        id            BIGSERIAL PRIMARY KEY,
                        center_id     BIGINT        NOT NULL REFERENCES centers (id),
                        group_id      BIGINT        NOT NULL REFERENCES study_groups (id),
                        student_id    BIGINT        NOT NULL REFERENCES users (id),
    -- Tur: ASSIGNMENT (vazifa) yoki EXAM (imtihon)
                        kind          VARCHAR(20)   NOT NULL,
    -- Vazifa bahosi bo'lsa, qaysi topshirishniki (bitta topshirishga bitta baho)
                        submission_id BIGINT UNIQUE REFERENCES submissions (id) ON DELETE CASCADE,
    -- Vazifa yoki imtihon nomi
                        title         VARCHAR(200)  NOT NULL,
                        score         NUMERIC(6, 2) NOT NULL CHECK (score >= 0),
                        max_score     NUMERIC(6, 2) NOT NULL CHECK (max_score > 0),
                        weight        NUMERIC(4, 2) NOT NULL CHECK (weight > 0),
                        comment       VARCHAR(1000),
    -- Bahoni qo'ygan o'qituvchi
                        graded_by     BIGINT REFERENCES users (id),
                        created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
                        updated_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
                        CONSTRAINT chk_grade_score CHECK (score <= max_score)
);

-- Bir o'quvchiga bir imtihon nomi bilan bitta baho (qayta qo'yilsa yangilanadi)
CREATE UNIQUE INDEX uq_exam_grade ON grades (group_id, student_id, title) WHERE kind = 'EXAM';
CREATE INDEX idx_grades_center ON grades (center_id);
CREATE INDEX idx_grades_student ON grades (student_id);
CREATE INDEX idx_grades_group ON grades (group_id);