CREATE TABLE public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  scopes text[] NOT NULL DEFAULT '{read}',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE, DELETE ON public.api_keys TO authenticated;
GRANT ALL ON public.api_keys TO service_role;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own keys select" ON public.api_keys FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "own keys update" ON public.api_keys FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "own keys delete" ON public.api_keys FOR DELETE TO authenticated USING (auth.uid() = owner_id);
CREATE INDEX api_keys_owner_idx ON public.api_keys(owner_id);
ALTER TABLE public.profiles ADD COLUMN ai_provider text NOT NULL DEFAULT 'lovable' CHECK (ai_provider IN ('lovable','muse'));