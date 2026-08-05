CREATE TABLE IF NOT EXISTS exam_types (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	type_code TEXT NOT NULL,
	type_name TEXT NOT NULL,
	assessment_kind TEXT NOT NULL,
	default_weight_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
	is_cumulative BOOLEAN NOT NULL DEFAULT FALSE,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT exam_types_unique UNIQUE (school_id, type_code),
	CONSTRAINT exam_types_assessment_kind_chk CHECK (assessment_kind IN ('continuous_assessment', 'mid_term', 'final_exam', 'mock_exam', 'placement', 'custom')),
	CONSTRAINT exam_types_weight_chk CHECK (default_weight_percent >= 0 AND default_weight_percent <= 100)
);

CREATE TABLE IF NOT EXISTS exams (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	academic_term_id UUID NOT NULL REFERENCES academic_terms(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE CASCADE,
	exam_type_id UUID NOT NULL REFERENCES exam_types(id) ON DELETE RESTRICT,
	exam_code CITEXT NOT NULL,
	exam_name TEXT NOT NULL,
	exam_date DATE,
	start_time TIME,
	end_time TIME,
	total_possible_marks NUMERIC(8,2) NOT NULL DEFAULT 0,
	pass_mark NUMERIC(8,2),
	weight_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
	results_locked BOOLEAN NOT NULL DEFAULT FALSE,
	locked_at TIMESTAMPTZ,
	status TEXT NOT NULL DEFAULT 'draft',
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	published_at TIMESTAMPTZ,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT exams_unique UNIQUE (school_id, exam_code),
	CONSTRAINT exams_weight_chk CHECK (weight_percent >= 0 AND weight_percent <= 100),
	CONSTRAINT exams_status_chk CHECK (status IN ('draft', 'scheduled', 'active', 'locked', 'published', 'archived')),
	CONSTRAINT exams_date_order_chk CHECK (end_time IS NULL OR start_time IS NULL OR end_time > start_time)
);

CREATE TABLE IF NOT EXISTS exam_subjects (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	exam_id UUID NOT NULL REFERENCES exams(id) ON DELETE CASCADE,
	subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
	max_marks NUMERIC(8,2) NOT NULL,
	pass_mark NUMERIC(8,2),
	weight_percent NUMERIC(5,2) NOT NULL DEFAULT 0,
	is_optional BOOLEAN NOT NULL DEFAULT FALSE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT exam_subjects_unique UNIQUE (exam_id, subject_id),
	CONSTRAINT exam_subjects_marks_chk CHECK (max_marks > 0),
	CONSTRAINT exam_subjects_weight_chk CHECK (weight_percent >= 0 AND weight_percent <= 100)
);

CREATE INDEX IF NOT EXISTS idx_exam_types_school_id ON exam_types (school_id, type_code);
CREATE INDEX IF NOT EXISTS idx_exams_school_id ON exams (school_id, academic_year_id, academic_term_id);
CREATE INDEX IF NOT EXISTS idx_exams_class_group_id ON exams (class_group_id, exam_date);
CREATE INDEX IF NOT EXISTS idx_exam_subjects_exam_id ON exam_subjects (exam_id);
CREATE INDEX IF NOT EXISTS idx_exam_subjects_subject_id ON exam_subjects (subject_id);

DROP TRIGGER IF EXISTS trg_exam_types_updated_at ON exam_types;
CREATE TRIGGER trg_exam_types_updated_at
BEFORE UPDATE ON exam_types
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_exams_updated_at ON exams;
CREATE TRIGGER trg_exams_updated_at
BEFORE UPDATE ON exams
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_exam_subjects_updated_at ON exam_subjects;
CREATE TRIGGER trg_exam_subjects_updated_at
BEFORE UPDATE ON exam_subjects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

