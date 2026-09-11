CREATE TABLE IF NOT EXISTS mark_entry_submissions (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	exam_subject_id UUID NOT NULL REFERENCES exam_subjects(id) ON DELETE CASCADE,
	teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
	status TEXT NOT NULL DEFAULT 'draft',
	submitted_at TIMESTAMPTZ,
	reviewed_at TIMESTAMPTZ,
	reviewed_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	returned_reason TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT mark_entry_submissions_unique UNIQUE (exam_subject_id, teacher_id),
	CONSTRAINT mark_entry_submissions_status_chk CHECK (status IN ('draft', 'submitted', 'returned', 'approved'))
);

CREATE INDEX IF NOT EXISTS idx_mark_entry_submissions_exam_subject ON mark_entry_submissions (exam_subject_id, status);
CREATE INDEX IF NOT EXISTS idx_mark_entry_submissions_teacher ON mark_entry_submissions (teacher_id, status);

DROP TRIGGER IF EXISTS trg_mark_entry_submissions_updated_at ON mark_entry_submissions;
CREATE TRIGGER trg_mark_entry_submissions_updated_at
BEFORE UPDATE ON mark_entry_submissions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
