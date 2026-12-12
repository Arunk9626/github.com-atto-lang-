-- Atto-Lang CyberShield AI — PostgreSQL Row Level Security Migration 002
-- Enforces strict tenant isolation on tenant-owned tables via app.current_organization_id

DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'memberships',
    'endpoints',
    'endpoint_agents',
    'endpoint_software',
    'integrations',
    'integration_sync_runs',
    'security_events',
    'vulnerabilities',
    'threat_indicators',
    'policies',
    'policy_versions',
    'risk_snapshots',
    'incidents',
    'incident_events',
    'ai_reports',
    'ai_usage',
    'subscriptions',
    'invoices',
    'usage_counters',
    'audit_logs',
    'api_keys',
    'notifications',
    'support_tickets'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_policy ON %I;', tbl);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_policy ON %I USING (
        current_setting(''app.is_super_admin'', true) = ''true''
        OR organization_id = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid
      ) WITH CHECK (
        current_setting(''app.is_super_admin'', true) = ''true''
        OR organization_id = NULLIF(current_setting(''app.current_organization_id'', true), '''')::uuid
      );',
      tbl
    );
  END LOOP;
END $$;
