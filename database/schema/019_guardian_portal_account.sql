ALTER TABLE guardians
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS ux_guardians_user_id
    ON guardians (user_id)
    WHERE user_id IS NOT NULL;
