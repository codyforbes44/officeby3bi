-- 1. Drive: shares and links can't be retargeted (finding: self-awarded access).
CREATE OR REPLACE FUNCTION public.drive_shares_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.item_id IS DISTINCT FROM OLD.item_id
      OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id) THEN
    RAISE EXCEPTION 'A share can''t be moved to another item or person' USING ERRCODE = '42501';
  END IF;
  SELECT owner_id INTO _owner FROM public.drive_items WHERE id = NEW.item_id;
  IF _owner IS NULL OR _owner IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'Only the owner can share this item' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.drive_shares_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER drive_shares_guard BEFORE INSERT OR UPDATE ON public.drive_shares
  FOR EACH ROW EXECUTE FUNCTION public.drive_shares_guard();

CREATE OR REPLACE FUNCTION public.drive_links_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _owner uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.item_id IS DISTINCT FROM OLD.item_id
      OR NEW.owner_id IS DISTINCT FROM OLD.owner_id
      OR NEW.token_hash IS DISTINCT FROM OLD.token_hash) THEN
    RAISE EXCEPTION 'A link can''t be moved to another item' USING ERRCODE = '42501';
  END IF;
  SELECT owner_id INTO _owner FROM public.drive_items WHERE id = NEW.item_id;
  IF _owner IS NULL OR _owner IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'Only the owner can link this item' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.drive_links_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER drive_links_guard BEFORE INSERT OR UPDATE ON public.drive_links
  FOR EACH ROW EXECUTE FUNCTION public.drive_links_guard();

ALTER POLICY "drive shares update" ON public.drive_shares
  USING (owner_id = (select auth.uid()))
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.drive_items i WHERE i.id = item_id AND i.owner_id = (select auth.uid())));

ALTER POLICY "drive links owner update" ON public.drive_links
  USING (owner_id = (select auth.uid()))
  WITH CHECK (owner_id = (select auth.uid()) AND EXISTS (
    SELECT 1 FROM public.drive_items i WHERE i.id = item_id AND i.owner_id = (select auth.uid())));

-- Signed-in users may only change a link's lifecycle fields.
REVOKE UPDATE ON public.drive_links FROM authenticated;
GRANT UPDATE (revoked_at, expires_at, allow_download) ON public.drive_links TO authenticated;

-- A share row only grants access when it was issued by the item's owner.
CREATE OR REPLACE FUNCTION public.drive_can_access(_item uuid, _min text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH RECURSIVE anc(id, parent_id, owner_id, depth) AS (
    SELECT id, parent_id, owner_id, 0 FROM public.drive_items WHERE id = _item
    UNION ALL
    SELECT d.id, d.parent_id, d.owner_id, a.depth + 1 FROM public.drive_items d JOIN anc a ON d.id = a.parent_id WHERE a.depth < 64
  )
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM anc WHERE owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.drive_shares s JOIN anc ON s.item_id = anc.id AND s.owner_id = anc.owner_id
               WHERE s.user_id = auth.uid() AND (_min = 'viewer' OR s.role = 'editor'))
  )
$$;

-- 2. Maps: per-user usage counters, reachable only by the server.
CREATE TABLE public.service_usage (
  user_id uuid NOT NULL,
  service text NOT NULL CHECK (length(service) BETWEEN 1 AND 40),
  window_start timestamptz NOT NULL,
  calls integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, service, window_start)
);
GRANT ALL ON public.service_usage TO service_role;
ALTER TABLE public.service_usage ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_service_quota(_user_id uuid, _service text, _per_minute integer, _per_day integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _now timestamptz := now(); _minute integer; _day bigint;
BEGIN
  IF _user_id IS NULL OR _service IS NULL OR _per_minute < 1 OR _per_day < 1 THEN RETURN false; END IF;
  DELETE FROM public.service_usage
    WHERE user_id = _user_id AND service = _service AND window_start < _now - interval '2 days';
  INSERT INTO public.service_usage (user_id, service, window_start, calls)
    VALUES (_user_id, _service, date_trunc('minute', _now), 1)
    ON CONFLICT (user_id, service, window_start) DO UPDATE SET calls = public.service_usage.calls + 1
    RETURNING calls INTO _minute;
  SELECT coalesce(sum(calls), 0) INTO _day FROM public.service_usage
    WHERE user_id = _user_id AND service = _service AND window_start > _now - interval '1 day';
  RETURN _minute <= _per_minute AND _day <= _per_day;
END $$;
REVOKE ALL ON FUNCTION public.consume_service_quota(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_service_quota(uuid, text, integer, integer) TO service_role;

-- 3. Meets: guests prove their seat with a secret ticket (only its hash is stored).
ALTER TABLE public.meeting_participants ADD COLUMN ticket_hash text;
COMMENT ON COLUMN public.meeting_participants.ticket_hash IS 'SHA-256 of the guest''s secret join ticket; null for hosts, who join through their signed-in session.';