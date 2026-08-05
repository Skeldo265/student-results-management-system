CREATE TABLE IF NOT EXISTS teachers (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
	employee_number CITEXT NOT NULL,
	first_name TEXT NOT NULL,
	middle_name TEXT,
	last_name TEXT NOT NULL,
	gender TEXT,
	phone_number TEXT,
	email CITEXT,
	qualification TEXT,
	employment_status TEXT NOT NULL DEFAULT 'active',
	hire_date DATE,
	resignation_date DATE,
	department_name TEXT,
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	deleted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT teachers_employee_number_unique UNIQUE (school_id, employee_number),
	CONSTRAINT teachers_gender_chk CHECK (gender IS NULL OR gender IN ('male', 'female', 'other', 'unspecified')),
	CONSTRAINT teachers_employment_status_chk CHECK (employment_status IN ('active', 'inactive', 'on_leave', 'resigned', 'terminated'))
);

CREATE INDEX IF NOT EXISTS idx_teachers_school_id ON teachers (school_id, last_name, first_name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_teachers_user_id ON teachers (user_id) WHERE deleted_at IS NULL;

DROP TRIGGER IF EXISTS trg_teachers_updated_at ON teachers;
CREATE TRIGGER trg_teachers_updated_at
BEFORE UPDATE ON teachers
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

