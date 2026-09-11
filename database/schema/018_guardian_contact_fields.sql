ALTER TABLE guardians
    ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_guardians_active_school ON guardians (school_id, last_name, first_name) WHERE deleted_at IS NULL;
