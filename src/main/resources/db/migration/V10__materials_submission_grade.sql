-- Dars materiallari: o'qituvchi guruhga yuklaydigan fayllar
CREATE TABLE materials (
                           id          BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki (tenant ustuni)
                           center_id   BIGINT        NOT NULL REFERENCES centers (id),
    -- Qaysi guruhga yuklangan
                           group_id    BIGINT        NOT NULL REFERENCES study_groups (id),
    -- Sarlavha
                           title       VARCHAR(200)  NOT NULL,
    -- Tavsif (ixtiyoriy)
                           description VARCHAR(1000),
    -- Saqlangan fayl kaliti
                           file_key    VARCHAR(255)  NOT NULL,
    -- Faylning asl nomi
                           file_name   VARCHAR(255)  NOT NULL,
    -- Fayl hajmi (bayt)
                           file_size   BIGINT        NOT NULL,
    -- Yuklagan o'qituvchi
                           uploaded_by BIGINT        NOT NULL REFERENCES users (id),
                           created_at  TIMESTAMPTZ   NOT NULL DEFAULT now(),
                           updated_at  TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_materials_center ON materials (center_id);
CREATE INDEX idx_materials_group ON materials (group_id);

-- R1: topshirishda oxirgi qo'yilgan ball va izoh (ko'rsatish uchun nusxa)
ALTER TABLE submissions ADD COLUMN score NUMERIC(6, 2);
ALTER TABLE submissions ADD COLUMN grade_comment VARCHAR(1000);

-- Oldin qo'yilgan baholarni nusxalab chiqamiz (bo'lsa)
UPDATE submissions s
SET score = g.score, grade_comment = g.comment
    FROM grades g
WHERE g.submission_id = s.id;