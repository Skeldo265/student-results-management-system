ALTER TABLE school_settings
    ADD COLUMN IF NOT EXISTS academic_year_start_date DATE,
    ADD COLUMN IF NOT EXISTS academic_year_end_date DATE;

UPDATE school_settings
SET academic_year_start_date = COALESCE(academic_year_start_date, MAKE_DATE(EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, academic_year_start_month, 1)),
    academic_year_end_date = COALESCE(academic_year_end_date, MAKE_DATE(EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER, academic_year_end_month, 1));

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'school_settings_date_range_chk'
    ) THEN
        ALTER TABLE school_settings
            ADD CONSTRAINT school_settings_date_range_chk
            CHECK (academic_year_start_date IS NULL OR academic_year_end_date IS NULL OR academic_year_end_date >= academic_year_start_date);
    END IF;
END $$;
