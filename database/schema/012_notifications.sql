CREATE TABLE IF NOT EXISTS notification_templates (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	template_code TEXT NOT NULL,
	template_name TEXT NOT NULL,
	audience_type TEXT NOT NULL,
	channel TEXT NOT NULL,
	subject_template TEXT,
	body_template TEXT NOT NULL,
	variables JSONB NOT NULL DEFAULT '[]'::jsonb,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT notification_templates_unique UNIQUE (school_id, template_code),
	CONSTRAINT notification_templates_audience_chk CHECK (audience_type IN ('guardian', 'student', 'staff', 'system')),
	CONSTRAINT notification_templates_channel_chk CHECK (channel IN ('email', 'whatsapp', 'sms'))
);

CREATE TABLE IF NOT EXISTS notification_batches (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	result_summary_id UUID REFERENCES student_result_summaries(id) ON DELETE CASCADE,
	template_id UUID REFERENCES notification_templates(id) ON DELETE SET NULL,
	channel TEXT NOT NULL,
	campaign_type TEXT NOT NULL,
	message_subject TEXT,
	message_body TEXT NOT NULL,
	payload JSONB NOT NULL DEFAULT '{}'::jsonb,
	status TEXT NOT NULL DEFAULT 'queued',
	scheduled_at TIMESTAMPTZ,
	sent_at TIMESTAMPTZ,
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT notification_batches_channel_chk CHECK (channel IN ('email', 'whatsapp', 'sms')),
	CONSTRAINT notification_batches_campaign_type_chk CHECK (campaign_type IN ('result_publication', 'attendance', 'fee', 'general', 'security')),
	CONSTRAINT notification_batches_status_chk CHECK (status IN ('queued', 'processing', 'sent', 'failed', 'cancelled'))
);

CREATE TABLE IF NOT EXISTS notification_recipients (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	notification_batch_id UUID NOT NULL REFERENCES notification_batches(id) ON DELETE CASCADE,
	guardian_id UUID REFERENCES guardians(id) ON DELETE CASCADE,
	student_id UUID REFERENCES students(id) ON DELETE CASCADE,
	recipient_name TEXT NOT NULL,
	recipient_address TEXT NOT NULL,
	channel TEXT NOT NULL,
	delivery_status TEXT NOT NULL DEFAULT 'pending',
	provider_name TEXT,
	provider_message_id TEXT,
	sent_at TIMESTAMPTZ,
	delivered_at TIMESTAMPTZ,
	failure_reason TEXT,
	retry_count INTEGER NOT NULL DEFAULT 0,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT notification_recipients_target_chk CHECK (guardian_id IS NOT NULL OR student_id IS NOT NULL),
	CONSTRAINT notification_recipients_channel_chk CHECK (channel IN ('email', 'whatsapp', 'sms')),
	CONSTRAINT notification_recipients_delivery_status_chk CHECK (delivery_status IN ('pending', 'queued', 'sent', 'delivered', 'failed', 'read')),
	CONSTRAINT notification_recipients_retry_count_chk CHECK (retry_count >= 0)
);

CREATE TABLE IF NOT EXISTS notification_delivery_attempts (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	notification_recipient_id UUID NOT NULL REFERENCES notification_recipients(id) ON DELETE CASCADE,
	attempt_no INTEGER NOT NULL,
	provider_name TEXT,
	request_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
	response_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
	succeeded BOOLEAN NOT NULL DEFAULT FALSE,
	attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT notification_delivery_attempts_unique UNIQUE (notification_recipient_id, attempt_no),
	CONSTRAINT notification_delivery_attempts_attempt_no_chk CHECK (attempt_no > 0)
);

CREATE INDEX IF NOT EXISTS idx_notification_templates_school_id ON notification_templates (school_id, template_code);
CREATE INDEX IF NOT EXISTS idx_notification_batches_school_id ON notification_batches (school_id, status, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_notification_batches_result_summary_id ON notification_batches (result_summary_id);
CREATE INDEX IF NOT EXISTS idx_notification_recipients_batch_id ON notification_recipients (notification_batch_id);
CREATE INDEX IF NOT EXISTS idx_notification_recipients_guardian_id ON notification_recipients (guardian_id);
CREATE INDEX IF NOT EXISTS idx_notification_recipients_student_id ON notification_recipients (student_id);
CREATE INDEX IF NOT EXISTS idx_notification_delivery_attempts_recipient_id ON notification_delivery_attempts (notification_recipient_id, attempt_no);

DROP TRIGGER IF EXISTS trg_notification_templates_updated_at ON notification_templates;
CREATE TRIGGER trg_notification_templates_updated_at
BEFORE UPDATE ON notification_templates
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notification_batches_updated_at ON notification_batches;
CREATE TRIGGER trg_notification_batches_updated_at
BEFORE UPDATE ON notification_batches
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notification_recipients_updated_at ON notification_recipients;
CREATE TRIGGER trg_notification_recipients_updated_at
BEFORE UPDATE ON notification_recipients
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_notification_delivery_attempts_updated_at ON notification_delivery_attempts;
CREATE TRIGGER trg_notification_delivery_attempts_updated_at
BEFORE UPDATE ON notification_delivery_attempts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

