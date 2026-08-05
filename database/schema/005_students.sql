CREATE TABLE IF NOT EXISTS students (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	first_name TEXT NOT NULL,
	middle_name TEXT,
	last_name TEXT NOT NULL,
	gender TEXT NOT NULL,
	date_of_birth DATE NOT NULL,
	nationality TEXT,
	birth_certificate_number CITEXT,
	photo_url TEXT,
	enrollment_status TEXT NOT NULL DEFAULT 'active',
	admission_date DATE,
	graduation_date DATE,
	status_reason TEXT,
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	deleted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT students_gender_chk CHECK (gender IN ('male', 'female', 'other', 'unspecified')),
	CONSTRAINT students_enrollment_status_chk CHECK (enrollment_status IN ('active', 'graduated', 'transferred', 'withdrawn', 'suspended', 'deceased')),
	CONSTRAINT students_dob_chk CHECK (date_of_birth <= CURRENT_DATE)
);

CREATE TABLE IF NOT EXISTS student_admissions (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	student_id UUID NOT NULL UNIQUE REFERENCES students(id) ON DELETE CASCADE,
	admission_number CITEXT NOT NULL,
	admission_date DATE NOT NULL,
	entry_year INTEGER,
	entry_term INTEGER,
	admission_type TEXT NOT NULL DEFAULT 'new',
	previous_school_name TEXT,
	previous_class_name TEXT,
	admission_class_name TEXT,
	admitted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	notes TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT student_admissions_number_unique UNIQUE (school_id, admission_number),
	CONSTRAINT student_admissions_type_chk CHECK (admission_type IN ('new', 'transfer', 're-admission'))
);

CREATE TABLE IF NOT EXISTS guardians (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	first_name TEXT NOT NULL,
	last_name TEXT NOT NULL,
	gender TEXT,
	relationship_summary TEXT,
	national_id CITEXT,
	primary_phone TEXT,
	secondary_phone TEXT,
	email CITEXT,
	postal_address TEXT,
	physical_address TEXT,
	occupation TEXT,
	employer_name TEXT,
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	deleted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT guardians_gender_chk CHECK (gender IS NULL OR gender IN ('male', 'female', 'other', 'unspecified'))
);

CREATE TABLE IF NOT EXISTS student_guardians (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
	guardian_id UUID NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
	relationship_type TEXT NOT NULL,
	is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
	is_financial_responsible BOOLEAN NOT NULL DEFAULT FALSE,
	can_receive_results BOOLEAN NOT NULL DEFAULT TRUE,
	can_receive_general_notifications BOOLEAN NOT NULL DEFAULT TRUE,
	custody_status TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT student_guardians_unique UNIQUE (student_id, guardian_id),
	CONSTRAINT student_guardians_relationship_chk CHECK (relationship_type IN ('mother', 'father', 'step_parent', 'guardian', 'sponsor', 'other'))
);

CREATE TABLE IF NOT EXISTS guardian_notification_preferences (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
	guardian_id UUID NOT NULL UNIQUE REFERENCES guardians(id) ON DELETE CASCADE,
	preferred_channel TEXT NOT NULL,
	secondary_channel TEXT,
	language_code TEXT NOT NULL DEFAULT 'en',
	timezone TEXT,
	receive_result_notifications BOOLEAN NOT NULL DEFAULT TRUE,
	receive_attendance_notifications BOOLEAN NOT NULL DEFAULT TRUE,
	receive_fee_notifications BOOLEAN NOT NULL DEFAULT TRUE,
	do_not_disturb_from TIME,
	do_not_disturb_to TIME,
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT guardian_notification_preferences_channel_chk CHECK (preferred_channel IN ('email', 'whatsapp', 'sms')),
	CONSTRAINT guardian_notification_preferences_secondary_chk CHECK (secondary_channel IS NULL OR secondary_channel IN ('email', 'whatsapp', 'sms'))
);

CREATE INDEX IF NOT EXISTS idx_students_school_id ON students (school_id, admission_number) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_students_status ON students (school_id, enrollment_status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_student_admissions_school_id ON student_admissions (school_id, admission_number);
CREATE INDEX IF NOT EXISTS idx_guardians_school_id ON guardians (school_id, last_name, first_name) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_student_guardians_student_id ON student_guardians (student_id);
CREATE INDEX IF NOT EXISTS idx_student_guardians_guardian_id ON student_guardians (guardian_id);

DROP TRIGGER IF EXISTS trg_students_updated_at ON students;
CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON students
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_admissions_updated_at ON student_admissions;
CREATE TRIGGER trg_student_admissions_updated_at
BEFORE UPDATE ON student_admissions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_guardians_updated_at ON guardians;
CREATE TRIGGER trg_guardians_updated_at
BEFORE UPDATE ON guardians
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_student_guardians_updated_at ON student_guardians;
CREATE TRIGGER trg_student_guardians_updated_at
BEFORE UPDATE ON student_guardians
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_guardian_notification_preferences_updated_at ON guardian_notification_preferences;
CREATE TRIGGER trg_guardian_notification_preferences_updated_at
BEFORE UPDATE ON guardian_notification_preferences
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

