CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  actor_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  action_name TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  before_data JSONB,
  after_data JSONB,
  request_id UUID,
  ip_address INET,
  user_agent TEXT,
  audit_source TEXT NOT NULL DEFAULT 'application',
  severity TEXT NOT NULL DEFAULT 'info',
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT audit_logs_severity_chk CHECK (severity IN ('debug', 'info', 'warning', 'error', 'critical'))
);

CREATE TABLE IF NOT EXISTS user_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  activity_type TEXT NOT NULL,
  activity_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS data_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  access_type TEXT NOT NULL,
  access_reason TEXT,
  access_context JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address INET,
  user_agent TEXT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT data_access_logs_access_type_chk CHECK (access_type IN ('read', 'export', 'update', 'delete', 'search', 'sync'))
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_school_id ON audit_logs (school_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_user_id ON audit_logs (actor_user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs (entity_type, entity_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON user_activity_logs (user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_school_id ON user_activity_logs (school_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_data_access_logs_user_id ON data_access_logs (user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_data_access_logs_entity ON data_access_logs (entity_type, entity_id, occurred_at DESC);

DROP TRIGGER IF EXISTS trg_audit_logs_updated_at ON audit_logs;
CREATE TRIGGER trg_audit_logs_updated_at
BEFORE UPDATE ON audit_logs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_activity_logs_updated_at ON user_activity_logs;
CREATE TRIGGER trg_user_activity_logs_updated_at
BEFORE UPDATE ON user_activity_logs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_data_access_logs_updated_at ON data_access_logs;
CREATE TRIGGER trg_data_access_logs_updated_at
BEFORE UPDATE ON data_access_logs
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
