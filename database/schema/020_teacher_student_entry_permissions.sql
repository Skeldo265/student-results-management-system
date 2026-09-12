CREATE TABLE IF NOT EXISTS school_teacher_student_permissions (
    school_id UUID PRIMARY KEY REFERENCES schools(id) ON DELETE CASCADE,
    allow_all_teachers BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS school_teacher_student_permission_grants (
    school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    granted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (school_id, teacher_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_student_permission_grants_teacher
    ON school_teacher_student_permission_grants (teacher_id);

DROP TRIGGER IF EXISTS trg_school_teacher_student_permissions_updated_at ON school_teacher_student_permissions;
CREATE TRIGGER trg_school_teacher_student_permissions_updated_at
BEFORE UPDATE ON school_teacher_student_permissions
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
