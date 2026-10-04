ALTER TABLE public.emails ADD COLUMN IF NOT EXISTS delivery_status text;
CREATE INDEX IF NOT EXISTS emails_message_id_idx ON public.emails (message_id);