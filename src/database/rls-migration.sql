-- Enable RLS on tenant-scoped tables
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE idempotency_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- RLS Policy for invoices
CREATE POLICY invoices_tenant_isolation ON invoices
  FOR ALL
  USING (
    CASE
      WHEN current_setting('app.is_super_admin', true) = 'true' THEN true
      ELSE tenant_id = current_setting('app.current_org_id', true)::uuid
    END
  );

-- RLS Policy for bank_transactions
CREATE POLICY bank_transactions_tenant_isolation ON bank_transactions
  FOR ALL
  USING (
    CASE
      WHEN current_setting('app.is_super_admin', true) = 'true' THEN true
      ELSE tenant_id = current_setting('app.current_org_id', true)::uuid
    END
  );

-- RLS Policy for matches
CREATE POLICY matches_tenant_isolation ON matches
  FOR ALL
  USING (
    CASE
      WHEN current_setting('app.is_super_admin', true) = 'true' THEN true
      ELSE tenant_id = current_setting('app.current_org_id', true)::uuid
    END
  );

-- RLS Policy for idempotency_keys
CREATE POLICY idempotency_keys_tenant_isolation ON idempotency_keys
  FOR ALL
  USING (
    CASE
      WHEN current_setting('app.is_super_admin', true) = 'true' THEN true
      ELSE tenant_id = current_setting('app.current_org_id', true)::uuid
    END
  );

-- RLS Policy for users
CREATE POLICY users_tenant_isolation ON users
  FOR ALL
  USING (
    CASE
      WHEN current_setting('app.is_super_admin', true) = 'true' THEN true
      ELSE tenant_id = current_setting('app.current_org_id', true)::uuid
    END
  );

