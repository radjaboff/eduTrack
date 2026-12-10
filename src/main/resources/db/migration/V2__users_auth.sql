-- Foydalanuvchilar jadvali (SUPER_ADMIN'da center_id bo'sh bo'ladi)
CREATE TABLE users (
    -- Birlamchi kalit
                       id             BIGSERIAL PRIMARY KEY,
    -- Qaysi markazga tegishli (platforma egasida NULL)
                       center_id      BIGINT REFERENCES centers (id),
    -- Ism
                       first_name     VARCHAR(80)  NOT NULL,
    -- Familiya
                       last_name      VARCHAR(80)  NOT NULL,
    -- Telefon: login sifatida ishlatiladi (+998XXXXXXXXX)
                       phone          VARCHAR(13)  NOT NULL,
    -- BCrypt bilan shifrlangan parol
                       password_hash  VARCHAR(100) NOT NULL,
    -- Rol: SUPER_ADMIN, ADMIN, TEACHER, STUDENT, PARENT
                       role           VARCHAR(20)  NOT NULL,
    -- Holat: ACTIVE yoki BLOCKED
                       status         VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE',
    -- Profil rasmi manzili
                       avatar_url     VARCHAR(255),
    -- O'chirilgan (soft delete) belgisi
                       deleted        BOOLEAN      NOT NULL DEFAULT FALSE,
                       created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
                       updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Telefon faqat o'chirilmagan foydalanuvchilar orasida noyob
CREATE UNIQUE INDEX uq_users_phone ON users (phone) WHERE deleted = FALSE;
-- Markaz bo'yicha tez qidirish uchun
CREATE INDEX idx_users_center_id ON users (center_id);

-- Refresh tokenlar (bazada faqat hash saqlanadi, tokenning o'zi emas)
CREATE TABLE refresh_tokens (
                                id          BIGSERIAL PRIMARY KEY,
    -- Token egasi; foydalanuvchi o'chsa tokenlari ham o'chadi
                                user_id     BIGINT      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- Tokenning SHA-256 hash'i (hex, 64 belgi)
                                token_hash  VARCHAR(64) NOT NULL UNIQUE,
    -- Amal qilish muddati tugash vaqti
                                expires_at  TIMESTAMPTZ NOT NULL,
    -- Bekor qilinganmi (logout yoki yangilanganda true bo'ladi)
                                revoked     BOOLEAN     NOT NULL DEFAULT FALSE,
                                created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
                                updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_refresh_tokens_user_id ON refresh_tokens (user_id);