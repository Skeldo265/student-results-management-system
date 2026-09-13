ALTER TABLE notification_recipients
    ADD COLUMN IF NOT EXISTS teacher_id UUID REFERENCES teachers(id) ON DELETE CASCADE;

ALTER TABLE notification_recipients
    DROP CONSTRAINT IF EXISTS notification_recipients_target_chk;

ALTER TABLE notification_recipients
    ADD CONSTRAINT notification_recipients_target_chk
    CHECK (guardian_id IS NOT NULL OR student_id IS NOT NULL OR teacher_id IS NOT NULL);

CREATE INDEX IF NOT EXISTS idx_notification_recipients_teacher_id
    ON notification_recipients (teacher_id);
