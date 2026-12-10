-- Ota-ona va o'quvchi bog'lanishi (M:N): bir ota-onaning bir nechta farzandi bo'lishi mumkin
CREATE TABLE parent_students (
                                 id          BIGSERIAL PRIMARY KEY,
    -- Qaysi markazda (tenant ustuni)
                                 center_id   BIGINT      NOT NULL REFERENCES centers (id),
    -- Ota-ona (users jadvalidagi PARENT roli)
                                 parent_id   BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- O'quvchi (users jadvalidagi STUDENT roli)
                                 student_id  BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
                                 created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
                                 updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Bir juftlik faqat bir marta bog'lanadi
                                 CONSTRAINT uq_parent_student UNIQUE (parent_id, student_id)
);

CREATE INDEX idx_parent_students_center ON parent_students (center_id);
CREATE INDEX idx_parent_students_student ON parent_students (student_id);

-- Markaz va rol bo'yicha foydalanuvchilarni tez filtrlash uchun
CREATE INDEX idx_users_center_role ON users (center_id, role);