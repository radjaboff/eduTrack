-- Yozuvni kim yaratgani va oxirgi marta kim o'zgartirganini saqlash.
-- created_by assignments va payments jadvallarida avvaldan mavjud.
ALTER TABLE centers
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE users
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE refresh_tokens
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE center_settings
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE center_features
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE parent_students
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE courses
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE study_groups
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE group_schedules
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE enrollments
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE lessons
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE attendance
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE assignments
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE submissions
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE grades
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE payments
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE center_holidays
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);

ALTER TABLE materials
    ADD COLUMN created_by BIGINT REFERENCES users (id),
    ADD COLUMN updated_by BIGINT REFERENCES users (id);
