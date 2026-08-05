CREATE TABLE IF NOT EXISTS student_marks (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	exam_subject_id UUID NOT NULL REFERENCES exam_subjects(id) ON DELETE CASCADE,
	student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
	teacher_id UUID REFERENCES teachers(id) ON DELETE SET NULL,
	raw_score NUMERIC(8,2),
	moderated_score NUMERIC(8,2),
	is_absent BOOLEAN NOT NULL DEFAULT FALSE,
	is_late_submission BOOLEAN NOT NULL DEFAULT FALSE,
	remark TEXT,
	entered_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	entered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT student_marks_unique UNIQUE (exam_subject_id, student_id),
	CONSTRAINT student_marks_score_chk CHECK (raw_score IS NULL OR raw_score >= 0),
	CONSTRAINT student_marks_moderated_score_chk CHECK (moderated_score IS NULL OR moderated_score >= 0)
);

CREATE INDEX IF NOT EXISTS idx_student_marks_exam_subject_id ON student_marks (exam_subject_id);
CREATE INDEX IF NOT EXISTS idx_student_marks_student_id ON student_marks (student_id);
CREATE INDEX IF NOT EXISTS idx_student_marks_school_id ON student_marks (school_id, entered_at DESC);
CREATE INDEX IF NOT EXISTS idx_student_marks_teacher_id ON student_marks (teacher_id, entered_at DESC);

DROP TRIGGER IF EXISTS trg_student_marks_updated_at ON student_marks;
CREATE TRIGGER trg_student_marks_updated_at
BEFORE UPDATE ON student_marks
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

