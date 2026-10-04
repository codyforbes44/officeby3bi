ALTER TYPE public.mail_folder ADD VALUE IF NOT EXISTS 'spam';

ALTER TABLE public.emails
  ADD COLUMN IF NOT EXISTS spam_reason text,
  ADD COLUMN IF NOT EXISTS list_unsubscribe text,
  ADD COLUMN IF NOT EXISTS list_unsubscribe_post boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS list_id text,
  ADD COLUMN IF NOT EXISTS unsubscribed_at timestamptz;

CREATE TABLE public.sender_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  pattern text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('block','allow')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_id, pattern)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sender_rules TO authenticated;
GRANT ALL ON public.sender_rules TO service_role;
ALTER TABLE public.sender_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sender rules" ON public.sender_rules FOR ALL TO authenticated
  USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE OR REPLACE FUNCTION public.purge_old_spam()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.email_attachments a USING public.emails e
   WHERE a.email_id = e.id AND e.folder::text = 'spam' AND e.created_at < now() - interval '30 days';
  DELETE FROM public.emails WHERE folder::text = 'spam' AND created_at < now() - interval '30 days';
END $$;
REVOKE ALL ON FUNCTION public.purge_old_spam() FROM PUBLIC, anon, authenticated;

CREATE EXTENSION IF NOT EXISTS pg_cron;
SELECT cron.schedule('purge-old-spam', '17 3 * * *', 'select public.purge_old_spam()');