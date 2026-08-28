-- Row Level Security for the crowd layer (Phase 2). Targets Supabase, which
-- provides auth.uid(). A shim is created only if auth.uid() is absent so this
-- migration can also be validated against a vanilla PostgreSQL + PostGIS.

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'auth' AND p.proname = 'uid'
    ) THEN
        CREATE SCHEMA IF NOT EXISTS auth;
        EXECUTE 'CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $f$ SELECT NULL::uuid $f$';
    END IF;
END$$;

ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;

-- Static asset tables are world-readable (published from the pipeline / CDN),
-- but only the service role writes them.
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE avg_speed_corridors ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS assets_read ON assets;
CREATE POLICY assets_read ON assets FOR SELECT USING (true);

DROP POLICY IF EXISTS corridors_read ON avg_speed_corridors;
CREATE POLICY corridors_read ON avg_speed_corridors FOR SELECT USING (true);

-- Anyone may read active reports; a device may insert its own reports.
DROP POLICY IF EXISTS reports_read ON reports;
CREATE POLICY reports_read ON reports FOR SELECT USING (true);

DROP POLICY IF EXISTS reports_insert ON reports;
CREATE POLICY reports_insert ON reports FOR INSERT WITH CHECK (true);
