ALTER TABLE public.emails ADD COLUMN IF NOT EXISTS alias_id uuid REFERENCES public.mailbox_aliases(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS emails_alias_idx ON public.emails(alias_id);
CREATE INDEX IF NOT EXISTS emails_owner_from_idx ON public.emails(owner_id, from_address);
CREATE INDEX IF NOT EXISTS emails_to_gin ON public.emails USING gin(to_addresses);
UPDATE public.emails e SET alias_id = a.id FROM public.mailbox_aliases a
  WHERE e.alias_id IS NULL AND a.owner_id = e.owner_id AND e.folder IN ('sent','drafts') AND lower(e.from_address) = a.address;
UPDATE public.emails e SET alias_id = a.id FROM public.mailbox_aliases a
  WHERE e.alias_id IS NULL AND a.owner_id = e.owner_id AND e.folder NOT IN ('sent','drafts') AND a.mailbox_id = e.mailbox_id
  AND (a.address = ANY(e.to_addresses) OR a.address = ANY(e.cc_addresses));