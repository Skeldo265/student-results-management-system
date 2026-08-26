CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,

    school_id UUID
        REFERENCES schools(id)
        ON DELETE SET NULL,

    session_token_hash TEXT NOT NULL UNIQUE,

    refresh_token_hash TEXT UNIQUE,

    ip_address INET,

    user_agent TEXT,

    device_fingerprint TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    expires_at TIMESTAMPTZ NOT NULL,

    refresh_expires_at TIMESTAMPTZ,

    revoked_at TIMESTAMPTZ,

    revoked_reason TEXT,

    logout_at TIMESTAMPTZ,

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT user_sessions_expiry_chk
        CHECK (expires_at > created_at),

    CONSTRAINT user_sessions_refresh_expiry_chk
        CHECK (
            refresh_expires_at IS NULL
            OR refresh_expires_at > created_at
        )
);


CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id
    ON user_sessions (user_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_school_id
    ON user_sessions (school_id);

CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at
    ON user_sessions (expires_at);

CREATE INDEX IF NOT EXISTS idx_user_sessions_active
    ON user_sessions (user_id, expires_at)
    WHERE revoked_at IS NULL
      AND logout_at IS NULL;


DROP TRIGGER IF EXISTS trg_user_sessions_updated_at
ON user_sessions;

CREATE TRIGGER trg_user_sessions_updated_at
BEFORE UPDATE ON user_sessions
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();