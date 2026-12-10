-- Markazlar (tenant) jadvali: har o'quv markaz bitta qator
CREATE TABLE centers (
    -- Birlamchi kalit, avtomatik oshadi
                         id          BIGSERIAL PRIMARY KEY,
    -- Markaz nomi
                         name        VARCHAR(150) NOT NULL,
    -- Manzil (ixtiyoriy)
                         address     VARCHAR(255),
    -- Telefon (ixtiyoriy)
                         phone       VARCHAR(20),
    -- Logo fayli manzili (ixtiyoriy)
                         logo_url    VARCHAR(255),
    -- Holat: ACTIVE yoki SUSPENDED
                         status      VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    -- Yaratilgan vaqt (UTC)
                         created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    -- Oxirgi o'zgargan vaqt (UTC)
                         updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);