-- Sweety database schema. Safe to run multiple times.

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           VARCHAR(100)  NOT NULL,
  email          VARCHAR(255)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  created_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

-- Emails are stored lower-cased; the unique index makes registration race-safe.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (LOWER(email));

DO $$
BEGIN
  CREATE TYPE reading_slot AS ENUM ('MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS readings (
  id            SERIAL PRIMARY KEY,
  user_id       INTEGER       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  reading_date  DATE          NOT NULL,
  slot          reading_slot  NOT NULL,
  value_mgdl    SMALLINT      NOT NULL CHECK (value_mgdl BETWEEN 40 AND 600),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  -- One reading per slot per day. With 4 slots this also caps a day at 4 readings.
  CONSTRAINT uq_readings_user_date_slot UNIQUE (user_id, reading_date, slot)
);

CREATE INDEX IF NOT EXISTS idx_readings_user_date ON readings (user_id, reading_date DESC);
