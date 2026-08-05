CREATE TABLE IF NOT EXISTS grading_scales (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	scale_code TEXT NOT NULL,
	scale_name TEXT NOT NULL,
	description TEXT,
	is_default BOOLEAN NOT NULL DEFAULT FALSE,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT grading_scales_unique UNIQUE (school_id, scale_code)
);

CREATE TABLE IF NOT EXISTS grade_boundaries (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	grading_scale_id UUID NOT NULL REFERENCES grading_scales(id) ON DELETE CASCADE,
	grade_letter TEXT NOT NULL,
	grade_point NUMERIC(5,2) NOT NULL,
	min_score NUMERIC(5,2) NOT NULL,
	max_score NUMERIC(5,2) NOT NULL,
	descriptor TEXT,
	sort_order SMALLINT NOT NULL DEFAULT 0,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT grade_boundaries_unique UNIQUE (grading_scale_id, grade_letter),
	CONSTRAINT grade_boundaries_range_chk CHECK (min_score >= 0 AND max_score <= 100 AND min_score <= max_score),
	CONSTRAINT grade_boundaries_point_chk CHECK (grade_point >= 0)
);

CREATE TABLE IF NOT EXISTS student_result_summaries (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	academic_term_id UUID NOT NULL REFERENCES academic_terms(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE CASCADE,
	student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
	grading_scale_id UUID NOT NULL REFERENCES grading_scales(id) ON DELETE RESTRICT,
	total_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
	total_possible_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
	average_percentage NUMERIC(6,2) NOT NULL DEFAULT 0,
	overall_grade_letter TEXT,
	overall_grade_point NUMERIC(5,2),
	class_position INTEGER,
	stream_position INTEGER,
	overall_position INTEGER,
	attendance_days INTEGER,
	days_present INTEGER,
	overall_comment TEXT,
	generated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	published_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	published_at TIMESTAMPTZ,
	is_published BOOLEAN NOT NULL DEFAULT FALSE,
	is_locked BOOLEAN NOT NULL DEFAULT FALSE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT student_result_summaries_unique UNIQUE (student_id, academic_year_id, academic_term_id, class_group_id),
	CONSTRAINT student_result_summaries_total_chk CHECK (total_marks >= 0 AND total_possible_marks >= 0 AND average_percentage >= 0 AND average_percentage <= 100),
	CONSTRAINT student_result_summaries_position_chk CHECK ((class_position IS NULL OR class_position > 0) AND (stream_position IS NULL OR stream_position > 0) AND (overall_position IS NULL OR overall_position > 0))
);

CREATE TABLE IF NOT EXISTS student_result_subjects (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	result_summary_id UUID NOT NULL REFERENCES student_result_summaries(id) ON DELETE CASCADE,
	subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
	exam_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
	total_possible_marks NUMERIC(10,2) NOT NULL DEFAULT 0,
	percentage_score NUMERIC(6,2) NOT NULL DEFAULT 0,
	grade_letter TEXT,
	grade_point NUMERIC(5,2),
	teacher_comment TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT student_result_subjects_unique UNIQUE (result_summary_id, subject_id),
	CONSTRAINT student_result_subjects_score_chk CHECK (exam_marks >= 0 AND total_possible_marks >= 0 AND percentage_score >= 0 AND percentage_score <= 100)
);

CREATE TABLE IF NOT EXISTS report_cards (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	student_result_summary_id UUID NOT NULL UNIQUE REFERENCES student_result_summaries(id) ON DELETE CASCADE,
	report_card_number CITEXT NOT NULL,
	issued_at TIMESTAMPTZ,
	issued_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	pdf_url TEXT,
	qr_code_value TEXT,
	remarks TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT report_cards_unique UNIQUE (school_id, report_card_number)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_grading_scales_default_per_school ON grading_scales (school_id) WHERE is_default AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_grading_scales_school_id ON grading_scales (school_id, scale_code);
CREATE INDEX IF NOT EXISTS idx_grade_boundaries_scale_id ON grade_boundaries (grading_scale_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_student_result_summaries_school_id ON student_result_summaries (school_id, academic_year_id, academic_term_id);
CREATE INDEX IF NOT EXISTS idx_student_result_summaries_student_id ON student_result_summaries (student_id, academic_year_id, academic_term_id);
CREATE INDEX IF NOT EXISTS idx_student_result_subjects_summary_id ON student_result_subjects (result_summary_id);
CREATE INDEX IF NOT EXISTS idx_student_result_subjects_subject_id ON student_result_subjects (subject_id);
CREATE INDEX IF NOT EXISTS idx_report_cards_school_id ON report_cards (school_id, issued_at DESC);

DROP TRIGGER IF EXISTS trg_grading_scales_updated_at ON grading_scales;
CREATE TRIGGER trg_grading_scales_updated_at
BEFORE UPDATE ON grading_scales
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_grade_boundaries_updated_at ON grade_boundaries;
CREATE TRIGGER trg_grade_boundaries_updated_at
BEFORE UPDATE ON grade_boundaries
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_result_summaries_updated_at ON student_result_summaries;
CREATE TRIGGER trg_student_result_summaries_updated_at
BEFORE UPDATE ON student_result_summaries
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_result_subjects_updated_at ON student_result_subjects;
CREATE TRIGGER trg_student_result_subjects_updated_at
BEFORE UPDATE ON student_result_subjects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_report_cards_updated_at ON report_cards;
CREATE TRIGGER trg_report_cards_updated_at
BEFORE UPDATE ON report_cards
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

