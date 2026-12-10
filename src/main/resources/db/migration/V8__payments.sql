-- To'lovlar: o'quvchining guruh uchun qilgan to'lovi
CREATE TABLE payments (
                          id           BIGSERIAL PRIMARY KEY,
    -- Qaysi markazniki (tenant ustuni)
                          center_id    BIGINT         NOT NULL REFERENCES centers (id),
                          student_id   BIGINT         NOT NULL REFERENCES users (id),
                          group_id     BIGINT         NOT NULL REFERENCES study_groups (id),
    -- To'lov summasi (musbat)
                          amount       NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    -- Usul: CASH, CARD yoki TRANSFER
                          method       VARCHAR(20)    NOT NULL,
    -- To'lov qilingan vaqt
                          paid_at      TIMESTAMPTZ    NOT NULL,
    -- Izoh (ixtiyoriy)
                          note         VARCHAR(255),
    -- Bekor qilinganmi (soft delete)
                          cancelled    BOOLEAN        NOT NULL DEFAULT FALSE,
    -- Qachon va kim bekor qilgan (audit)
                          cancelled_at TIMESTAMPTZ,
                          cancelled_by BIGINT REFERENCES users (id),
    -- To'lovni kim qabul qilgan
                          created_by   BIGINT REFERENCES users (id),
                          created_at   TIMESTAMPTZ    NOT NULL DEFAULT now(),
                          updated_at   TIMESTAMPTZ    NOT NULL DEFAULT now()
);

-- Qarz hisobi uchun: faqat bekor qilinmagan to'lovlar o'quvchi va guruh bo'yicha
CREATE INDEX idx_payments_student_group ON payments (student_id, group_id) WHERE cancelled = FALSE;
-- Ro'yxat va sana filtri uchun
CREATE INDEX idx_payments_center_paid_at ON payments (center_id, paid_at DESC);