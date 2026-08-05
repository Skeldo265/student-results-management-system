CREATE TABLE IF NOT EXISTS users (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
	email CITEXT NOT NULL UNIQUE,
	username CITEXT UNIQUE,
	phone_number TEXT UNIQUE,
	password_hash TEXT NOT NULL,
	password_changed_at TIMESTAMPTZ,
	password_reset_token_hash TEXT,
	password_reset_expires_at TIMESTAMPTZ,
	account_status TEXT NOT NULL DEFAULT 'pending',
	email_verified_at TIMESTAMPTZ,
	phone_verified_at TIMESTAMPTZ,
	last_login_at TIMESTAMPTZ,
	last_login_ip INET,
	failed_login_attempts INTEGER NOT NULL DEFAULT 0,
	locked_until TIMESTAMPTZ,
	must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
	created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	updated_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	deleted_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	deleted_at TIMESTAMPTZ,
	CONSTRAINT users_account_status_chk CHECK (account_status IN ('pending', 'active', 'inactive', 'suspended', 'locked')),
	CONSTRAINT users_failed_login_attempts_chk CHECK (failed_login_attempts >= 0)
);

CREATE TABLE IF NOT EXISTS user_roles (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
	school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
	assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
	assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT user_roles_assignment_scope_chk CHECK (school_id IS NOT NULL OR assigned_by_user_id IS NULL)
);

CREATE TABLE IF NOT EXISTS user_login_history (
	id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
	user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
	login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	logout_at TIMESTAMPTZ,
	ip_address INET,
	user_agent TEXT,
	login_success BOOLEAN NOT NULL DEFAULT TRUE,
	failure_reason TEXT,
	session_id UUID,
	device_fingerprint TEXT,
	created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
	CONSTRAINT user_login_history_success_chk CHECK ((login_success = TRUE AND failure_reason IS NULL) OR (login_success = FALSE))
);

CREATE INDEX IF NOT EXISTS idx_users_school_id ON users (school_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_users_account_status ON users (account_status);
CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles (user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_school_id ON user_roles (school_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_user_roles_unique_assignment ON user_roles (user_id, role_id, COALESCE(school_id, '00000000-0000-0000-0000-000000000000'::uuid));
CREATE INDEX IF NOT EXISTS idx_user_login_history_user_id ON user_login_history (user_id, login_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_login_history_school_id ON user_login_history (school_id, login_at DESC);

DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_roles_updated_at ON user_roles;
CREATE TRIGGER trg_user_roles_updated_at
BEFORE UPDATE ON user_roles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_login_history_updated_at ON user_login_history;
CREATE TRIGGER trg_user_login_history_updated_at
BEFORE UPDATE ON user_login_history
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

