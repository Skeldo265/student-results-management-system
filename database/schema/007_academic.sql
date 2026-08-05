CREATE TABLE IF NOT EXISTS academic_years (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	year_label TEXT NOT NULL,
	start_date DATE NOT NULL,
	end_date DATE NOT NULL,
	is_current BOOLEAN NOT NULL DEFAULT FALSE,
	status TEXT NOT NULL DEFAULT 'active',
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT academic_years_unique UNIQUE (school_id, year_label),
	CONSTRAINT academic_years_dates_chk CHECK (end_date > start_date),
	CONSTRAINT academic_years_status_chk CHECK (status IN ('active', 'closed', 'archived'))
);

CREATE TABLE IF NOT EXISTS academic_terms (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	term_number SMALLINT NOT NULL,
	term_name TEXT NOT NULL,
	start_date DATE NOT NULL,
	end_date DATE NOT NULL,
	is_current BOOLEAN NOT NULL DEFAULT FALSE,
	status TEXT NOT NULL DEFAULT 'active',
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT academic_terms_unique UNIQUE (academic_year_id, term_number),
	CONSTRAINT academic_terms_dates_chk CHECK (end_date > start_date),
	CONSTRAINT academic_terms_number_chk CHECK (term_number BETWEEN 1 AND 4),
	CONSTRAINT academic_terms_status_chk CHECK (status IN ('active', 'closed', 'archived'))
);

CREATE TABLE IF NOT EXISTS form_levels (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	form_code TEXT NOT NULL,
	form_name TEXT NOT NULL,
	sort_order SMALLINT NOT NULL,
	description TEXT,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT form_levels_unique UNIQUE (school_id, form_code),
	CONSTRAINT form_levels_sort_order_chk CHECK (sort_order >= 0)
);

CREATE TABLE IF NOT EXISTS streams (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	stream_code TEXT NOT NULL,
	stream_name TEXT NOT NULL,
	description TEXT,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT streams_unique UNIQUE (school_id, stream_code)
);

CREATE TABLE IF NOT EXISTS class_groups (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	form_level_id UUID NOT NULL REFERENCES form_levels(id) ON DELETE RESTRICT,
	stream_id UUID REFERENCES streams(id) ON DELETE RESTRICT,
	class_code CITEXT NOT NULL,
	class_name TEXT NOT NULL,
	capacity INTEGER,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT class_groups_code_unique UNIQUE (school_id, class_code),
	CONSTRAINT class_groups_capacity_chk CHECK (capacity IS NULL OR capacity > 0)
);

CREATE TABLE IF NOT EXISTS student_class_history (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE RESTRICT,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	academic_term_id UUID REFERENCES academic_terms(id) ON DELETE SET NULL,
	start_date DATE NOT NULL,
	end_date DATE,
	movement_type TEXT NOT NULL DEFAULT 'enrolled',
	promoted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	remarks TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT student_class_history_dates_chk CHECK (end_date IS NULL OR end_date >= start_date),
	CONSTRAINT student_class_history_movement_chk CHECK (movement_type IN ('enrolled', 'promoted', 'transferred', 'repeated', 'withdrawn'))
);

CREATE TABLE IF NOT EXISTS teacher_class_assignments (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
	class_group_id UUID NOT NULL REFERENCES class_groups(id) ON DELETE CASCADE,
	academic_year_id UUID NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
	academic_term_id UUID REFERENCES academic_terms(id) ON DELETE SET NULL,
	assignment_role TEXT NOT NULL DEFAULT 'class_teacher',
	assigned_from DATE,
	assigned_to DATE,
	assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT teacher_class_assignments_role_chk CHECK (assignment_role IN ('class_teacher', 'form_teacher', 'subject_supervisor', 'assistant')),
	CONSTRAINT teacher_class_assignments_dates_chk CHECK (assigned_to IS NULL OR assigned_from IS NULL OR assigned_to >= assigned_from)
);

CREATE UNIQUE INDEX IF NOT EXISTS ux_academic_years_current_per_school ON academic_years (school_id) WHERE is_current AND deleted_at IS NULL;
CREATE UNIQUE INDEX IF NOT EXISTS ux_academic_terms_current_per_year ON academic_terms (academic_year_id) WHERE is_current AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_academic_years_school_id ON academic_years (school_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_academic_terms_year_id ON academic_terms (academic_year_id, term_number);
CREATE INDEX IF NOT EXISTS idx_form_levels_school_id ON form_levels (school_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_streams_school_id ON streams (school_id, stream_name);
CREATE INDEX IF NOT EXISTS idx_class_groups_school_id ON class_groups (school_id, academic_year_id, class_code);
CREATE UNIQUE INDEX IF NOT EXISTS ux_class_groups_unique ON class_groups (school_id, academic_year_id, form_level_id, COALESCE(stream_id, '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX IF NOT EXISTS idx_student_class_history_student_id ON student_class_history (student_id, start_date DESC);
CREATE INDEX IF NOT EXISTS idx_teacher_class_assignments_teacher_id ON teacher_class_assignments (teacher_id, academic_year_id);
CREATE INDEX IF NOT EXISTS idx_teacher_class_assignments_class_group_id ON teacher_class_assignments (class_group_id, academic_year_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_teacher_class_assignments_unique ON teacher_class_assignments (teacher_id, class_group_id, academic_year_id, COALESCE(academic_term_id, '00000000-0000-0000-0000-000000000000'::uuid));

DROP TRIGGER IF EXISTS trg_academic_years_updated_at ON academic_years;
CREATE TRIGGER trg_academic_years_updated_at
BEFORE UPDATE ON academic_years
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_academic_terms_updated_at ON academic_terms;
CREATE TRIGGER trg_academic_terms_updated_at
BEFORE UPDATE ON academic_terms
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_form_levels_updated_at ON form_levels;
CREATE TRIGGER trg_form_levels_updated_at
BEFORE UPDATE ON form_levels
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_streams_updated_at ON streams;
CREATE TRIGGER trg_streams_updated_at
BEFORE UPDATE ON streams
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_class_groups_updated_at ON class_groups;
CREATE TRIGGER trg_class_groups_updated_at
BEFORE UPDATE ON class_groups
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_class_history_updated_at ON student_class_history;
CREATE TRIGGER trg_student_class_history_updated_at
BEFORE UPDATE ON student_class_history
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_teacher_class_assignments_updated_at ON teacher_class_assignments;
CREATE TRIGGER trg_teacher_class_assignments_updated_at
BEFORE UPDATE ON teacher_class_assignments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

