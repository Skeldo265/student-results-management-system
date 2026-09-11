ALTER TABLE student_result_summaries
	ADD COLUMN IF NOT EXISTS result_status TEXT NOT NULL DEFAULT 'calculated',
	ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ,
	ADD COLUMN IF NOT EXISTS reviewed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
	ADD COLUMN IF NOT EXISTS approved_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE student_result_summaries
	DROP CONSTRAINT IF EXISTS student_result_summaries_status_chk;
ALTER TABLE student_result_summaries
	ADD CONSTRAINT student_result_summaries_status_chk CHECK (result_status IN ('calculated', 'reviewed', 'approved', 'released'));

CREATE INDEX IF NOT EXISTS idx_student_result_summaries_status ON student_result_summaries (school_id, result_status, is_published);
