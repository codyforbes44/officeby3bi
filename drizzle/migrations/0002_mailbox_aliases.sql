CREATE TABLE public.mailbox_aliases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  mailbox_id uuid NOT NULL REFERENCES public.mailboxes(id) ON DELETE CASCADE,
  domain_id uuid NOT NULL REFERENCES public.domains(id) ON DELETE CASCADE,
  address text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mailbox_aliases TO authenticated;
GRANT ALL ON public.mailbox_aliases TO service_role;
ALTER TABLE public.mailbox_aliases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own aliases all" ON public.mailbox_aliases FOR ALL TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (SELECT 1 FROM public.mailboxes m WHERE m.id = mailbox_id AND m.owner_id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.domains dm WHERE dm.id = domain_id AND dm.owner_id = auth.uid())
  );

CREATE OR REPLACE FUNCTION public.alias_address_free()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  NEW.address := lower(NEW.address);
  IF EXISTS (SELECT 1 FROM public.mailboxes WHERE address = NEW.address) THEN
    RAISE EXCEPTION 'That address already exists' USING ERRCODE = '23505';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER mailbox_aliases_address_free BEFORE INSERT OR UPDATE ON public.mailbox_aliases
  FOR EACH ROW EXECUTE FUNCTION public.alias_address_free();