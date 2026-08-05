CREATE TABLE IF NOT EXISTS subject_categories (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	category_code TEXT NOT NULL,
	category_name TEXT NOT NULL,
	description TEXT,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT subject_categories_unique UNIQUE (school_id, category_code)
);

CREATE TABLE IF NOT EXISTS subjects (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	subject_category_id UUID REFERENCES subject_categories(id) ON DELETE SET NULL,
	subject_code CITEXT NOT NULL,
	subject_name TEXT NOT NULL,
	short_name TEXT,
	description TEXT,
	is_core BOOLEAN NOT NULL DEFAULT TRUE,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT subjects_unique UNIQUE (school_id, subject_code)
);

CREATE TABLE IF NOT EXISTS class_subjects (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE CASCADE,
	subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
	is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
	tuition_subject BOOLEAN NOT NULL DEFAULT FALSE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT class_subjects_unique UNIQUE (class_group_id, subject_id)
);

CREATE TABLE IF NOT EXISTS teacher_subject_assignments (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
	subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE CASCADE,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	academic_term_id UUID REFERENCES academic_terms(id) ON DELETE SET NULL,
	assignment_type TEXT NOT NULL DEFAULT 'teaching',
	is_primary BOOLEAN NOT NULL DEFAULT FALSE,
	assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT teacher_subject_assignments_type_chk CHECK (assignment_type IN ('teaching', 'moderation', 'mark_entry', 'supervision'))
);

CREATE INDEX IF NOT EXISTS idx_subject_categories_school_id ON subject_categories (school_id, category_name);
CREATE INDEX IF NOT EXISTS idx_subjects_school_id ON subjects (school_id, subject_name);
CREATE INDEX IF NOT EXISTS idx_subjects_category_id ON subjects (subject_category_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_class_group_id ON class_subjects (class_group_id);
CREATE INDEX IF NOT EXISTS idx_class_subjects_subject_id ON class_subjects (subject_id);
CREATE INDEX IF NOT EXISTS idx_teacher_subject_assignments_teacher_id ON teacher_subject_assignments (teacher_id, academic_year_id);
CREATE INDEX IF NOT EXISTS idx_teacher_subject_assignments_subject_id ON teacher_subject_assignments (subject_id, class_group_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_teacher_subject_assignments_unique ON teacher_subject_assignments (teacher_id, subject_id, class_group_id, academic_year_id, COALESCE(academic_term_id, '00000000-0000-0000-0000-000000000000'::uuid));

DROP TRIGGER IF EXISTS trg_subject_categories_updated_at ON subject_categories;
CREATE TRIGGER trg_subject_categories_updated_at
BEFORE UPDATE ON subject_categories
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_subjects_updated_at ON subjects;
CREATE TRIGGER trg_subjects_updated_at
BEFORE UPDATE ON subjects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_class_subjects_updated_at ON class_subjects;
CREATE TRIGGER trg_class_subjects_updated_at
BEFORE UPDATE ON class_subjects
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_teacher_subject_assignments_updated_at ON teacher_subject_assignments;
CREATE TRIGGER trg_teacher_subject_assignments_updated_at
BEFORE UPDATE ON teacher_subject_assignments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

