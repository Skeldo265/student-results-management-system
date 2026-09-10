ALTER TABLE guardians
ADD COLUMN IF NOT EXISTS whatsapp_phone TEXT;

CREATE INDEX IF NOT EXISTS idx_guardians_whatsapp_phone
ON guardians (whatsapp_phone)
WHERE whatsapp_phone IS NOT NULL AND deleted_at IS NULL;