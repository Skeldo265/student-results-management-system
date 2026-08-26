CREATE TABLE IF NOT EXISTS schools (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	instance_key BOOLEAN NOT NULL DEFAULT TRUE UNIQUE,
	school_code CITEXT NOT NULL UNIQUE,
	school_name TEXT NOT NULL,
	registration_number CITEXT,
	ministry_registration_number CITEXT,
	school_type TEXT NOT NULL DEFAULT 'secondary',
	ownership_type TEXT,
	email CITEXT,
	phone_number TEXT,
	website TEXT,
	timezone TEXT NOT NULL DEFAULT 'UTC',
	currency_code CHAR(3) NOT NULL DEFAULT 'USD',
	is_active BOOLEAN NOT NULL DEFAULT TRUE,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT schools_currency_code_chk CHECK (currency_code ~ '^[A-Z]{3}$')
);

CREATE TABLE IF NOT EXISTS school_details (
	school_id UUID PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
	legal_name TEXT,
	slogan TEXT,
	motto TEXT,
	logo_url TEXT,
	cover_image_url TEXT,
	address_line1 TEXT,
	address_line2 TEXT,
	city TEXT,
	district TEXT,
	region TEXT,
	postal_address TEXT,
	country_code CHAR(2),
	established_year SMALLINT,
	principal_name TEXT,
	principal_title TEXT,
	contact_person_name TEXT,
	contact_person_phone TEXT,
	contact_person_email CITEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT school_details_country_code_chk CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$'),
	CONSTRAINT school_details_established_year_chk CHECK (established_year IS NULL OR established_year BETWEEN 1800 AND EXTRACT(YEAR FROM CURRENT_DATE)::INT + 1)
);

CREATE TABLE IF NOT EXISTS school_settings (
	school_id UUID PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
	academic_year_start_month SMALLINT NOT NULL DEFAULT 1,
	academic_year_end_month SMALLINT NOT NULL DEFAULT 12,
	term_count SMALLINT NOT NULL DEFAULT 3,
	enable_positioning BOOLEAN NOT NULL DEFAULT TRUE,
	enable_report_card_publishing BOOLEAN NOT NULL DEFAULT TRUE,
	enable_result_sms BOOLEAN NOT NULL DEFAULT TRUE,
	enable_result_email BOOLEAN NOT NULL DEFAULT TRUE,
	enable_result_whatsapp BOOLEAN NOT NULL DEFAULT TRUE,
	result_visibility_policy TEXT NOT NULL DEFAULT 'guardian_only',
	academic_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
	communication_configuration JSONB NOT NULL DEFAULT '{}'::jsonb,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT school_settings_months_chk CHECK (academic_year_start_month BETWEEN 1 AND 12 AND academic_year_end_month BETWEEN 1 AND 12),
	CONSTRAINT school_settings_term_count_chk CHECK (term_count BETWEEN 1 AND 4)
);

CREATE INDEX IF NOT EXISTS idx_schools_school_name ON schools (school_name);
CREATE INDEX IF NOT EXISTS idx_schools_is_active ON schools (is_active) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_school_details_city ON school_details (city);

DROP TRIGGER IF EXISTS trg_schools_updated_at ON schools;
CREATE TRIGGER trg_schools_updated_at
BEFORE UPDATE ON schools
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_school_details_updated_at ON school_details;
CREATE TRIGGER trg_school_details_updated_at
BEFORE UPDATE ON school_details
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_school_settings_updated_at ON school_settings;
CREATE TRIGGER trg_school_settings_updated_at
BEFORE UPDATE ON school_settings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

