CREATE TABLE public.api_key_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  key_id uuid NOT NULL REFERENCES public.api_keys(id) ON DELETE CASCADE,
  key_name text NOT NULL,
  action text NOT NULL,
  ok boolean NOT NULL,
  status text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX api_key_events_key_created_idx ON public.api_key_events (key_id, created_at DESC);
CREATE INDEX api_key_events_owner_created_idx ON public.api_key_events (owner_id, created_at DESC);

GRANT SELECT ON public.api_key_events TO authenticated;
GRANT ALL ON public.api_key_events TO service_role;

ALTER TABLE public.api_key_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners read their key activity" ON public.api_key_events
  FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.purge_old_api_key_events()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.api_key_events WHERE created_at < now() - interval '90 days';
$$;
REVOKE ALL ON FUNCTION public.purge_old_api_key_events() FROM PUBLIC, anon, authenticated;

SELECT cron.schedule('purge-old-api-key-events', '27 3 * * *', 'select public.purge_old_api_key_events()');