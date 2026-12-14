-- 1. Durable limits for public (signed-out) endpoints. Server-only.
CREATE TABLE public.public_quota (
  bucket text NOT NULL,
  window_start timestamptz NOT NULL,
  calls integer NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket, window_start)
);
CREATE INDEX public_quota_window_idx ON public.public_quota (window_start);
REVOKE ALL ON public.public_quota FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.public_quota TO service_role;
ALTER TABLE public.public_quota ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.consume_public_quota(_bucket text, _limit integer, _window_seconds integer)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE _start timestamptz; _calls integer;
BEGIN
  IF _bucket IS NULL OR length(_bucket) < 1 OR length(_bucket) > 200
     OR _limit IS NULL OR _limit < 1 OR _window_seconds IS NULL OR _window_seconds < 1 OR _window_seconds > 86400 THEN
    RETURN false;
  END IF;
  _start := to_timestamp(floor(extract(epoch FROM now()) / _window_seconds) * _window_seconds);
  DELETE FROM public.public_quota WHERE window_start < now() - interval '2 days';
  INSERT INTO public.public_quota (bucket, window_start, calls) VALUES (_bucket, _start, 1)
    ON CONFLICT (bucket, window_start) DO UPDATE SET calls = public.public_quota.calls + 1
    RETURNING calls INTO _calls;
  RETURN _calls <= _limit;
END $$;
REVOKE ALL ON FUNCTION public.consume_public_quota(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_public_quota(text, integer, integer) TO service_role;

-- 2. Role checks: only about yourself; never for signed-out callers.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (_user_id = auth.uid() OR coalesce(auth.role(), 'service_role') = 'service_role')
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- 3. Trusted record of mail domains (ownership, provider link, verified status). Server-only.
CREATE TABLE public.mail_domain_registry (
  name text PRIMARY KEY,
  owner_id uuid NOT NULL,
  provider_id text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  domain_id uuid,
  checked_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mail_domain_registry_domain_idx ON public.mail_domain_registry (domain_id) WHERE domain_id IS NOT NULL;
CREATE INDEX mail_domain_registry_owner_idx ON public.mail_domain_registry (owner_id);
REVOKE ALL ON public.mail_domain_registry FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.mail_domain_registry TO service_role;
ALTER TABLE public.mail_domain_registry ENABLE ROW LEVEL SECURITY;

INSERT INTO public.mail_domain_registry (name, owner_id, provider_id, status, domain_id)
  SELECT lower(name), owner_id, provider_id, status, id FROM public.domains WHERE provider_id IS NOT NULL
  ON CONFLICT DO NOTHING;

-- A domain's name and owner are fixed for account holders once it exists.
CREATE OR REPLACE FUNCTION public.domains_identity_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon')
     AND (NEW.name IS DISTINCT FROM OLD.name OR NEW.owner_id IS DISTINCT FROM OLD.owner_id) THEN
    RAISE EXCEPTION 'A domain can''t be renamed or moved to another account' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.domains_identity_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER domains_identity_guard BEFORE UPDATE ON public.domains
  FOR EACH ROW EXECUTE FUNCTION public.domains_identity_guard();

-- Account holders can only put an address on a domain they own, and it must be on that domain.
CREATE OR REPLACE FUNCTION public.mail_address_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.address IS NOT DISTINCT FROM OLD.address
     AND NEW.domain_id IS NOT DISTINCT FROM OLD.domain_id
     AND NEW.owner_id IS NOT DISTINCT FROM OLD.owner_id THEN
    RETURN NEW;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.domains d
    WHERE d.id = NEW.domain_id AND d.owner_id = auth.uid()
      AND lower(NEW.address) ~ '^[^@[:space:]]+@[^@[:space:]]+$'
      AND split_part(lower(NEW.address), '@', 2) = lower(d.name)
  ) THEN
    RAISE EXCEPTION 'That address isn''t on a domain you own' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.mail_address_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER mailboxes_address_guard BEFORE INSERT OR UPDATE ON public.mailboxes
  FOR EACH ROW EXECUTE FUNCTION public.mail_address_guard();
CREATE TRIGGER mailbox_aliases_address_guard BEFORE INSERT OR UPDATE ON public.mailbox_aliases
  FOR EACH ROW EXECUTE FUNCTION public.mail_address_guard();

-- 4. Unsubscribe details come only from the mail system, never from the account holder.
CREATE OR REPLACE FUNCTION public.emails_unsubscribe_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.list_unsubscribe := NULL;
    NEW.list_unsubscribe_post := false;
    NEW.list_id := NULL;
  ELSE
    NEW.list_unsubscribe := OLD.list_unsubscribe;
    NEW.list_unsubscribe_post := OLD.list_unsubscribe_post;
    NEW.list_id := OLD.list_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.emails_unsubscribe_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER emails_unsubscribe_guard BEFORE INSERT OR UPDATE ON public.emails
  FOR EACH ROW EXECUTE FUNCTION public.emails_unsubscribe_guard();

-- 5. Drive: permanent deletion belongs to the owner (or the editor who uploaded that file).
ALTER POLICY "drive items delete" ON public.drive_items
  USING (owner_id = (SELECT auth.uid())
     OR (created_by = (SELECT auth.uid()) AND kind = 'file' AND public.drive_can_access(id, 'editor')));

CREATE OR REPLACE FUNCTION public.drive_object_can_delete(_name text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  BEGIN _id := split_part(_name, '/', 2)::uuid; EXCEPTION WHEN others THEN RETURN false; END;
  RETURN EXISTS (
    SELECT 1 FROM public.drive_items i
    WHERE i.id = _id AND i.storage_path = _name
      AND (i.owner_id = auth.uid()
        OR (i.created_by = auth.uid() AND i.kind = 'file' AND public.drive_can_access(i.id, 'editor'))));
END $$;
REVOKE ALL ON FUNCTION public.drive_object_can_delete(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.drive_object_can_delete(text) TO authenticated, service_role;
ALTER POLICY "drive objects delete" ON storage.objects
  USING (bucket_id = 'drive' AND public.drive_object_can_delete(name));

-- Download-time check: may this person, share link or access key open this file right now?
CREATE OR REPLACE FUNCTION public.drive_file_for_ticket(_kind text, _subject uuid, _item uuid, _download boolean)
RETURNS TABLE(storage_path text, name text) LANGUAGE sql STABLE SET search_path = public AS $$
  WITH RECURSIVE anc(id, parent_id, owner_id, trashed, depth) AS (
    SELECT i.id, i.parent_id, i.owner_id, i.trashed_at IS NOT NULL, 0 FROM public.drive_items i WHERE i.id = _item
    UNION ALL
    SELECT d.id, d.parent_id, d.owner_id, d.trashed_at IS NOT NULL, a.depth + 1
      FROM public.drive_items d JOIN anc a ON d.id = a.parent_id WHERE a.depth < 64
  )
  SELECT i.storage_path, i.name FROM public.drive_items i
  WHERE i.id = _item AND i.kind = 'file' AND i.storage_path IS NOT NULL AND (
    (_kind = 'user' AND (i.owner_id = _subject OR (
        NOT EXISTS (SELECT 1 FROM anc WHERE trashed)
        AND EXISTS (SELECT 1 FROM public.drive_shares s JOIN anc ON s.item_id = anc.id AND s.owner_id = anc.owner_id
                    WHERE s.user_id = _subject))))
    OR (_kind = 'link' AND NOT EXISTS (SELECT 1 FROM anc WHERE trashed)
        AND EXISTS (SELECT 1 FROM public.drive_links l JOIN anc ON anc.id = l.item_id AND anc.owner_id = l.owner_id
                    WHERE l.id = _subject AND l.revoked_at IS NULL
                      AND (l.expires_at IS NULL OR l.expires_at > now())
                      AND (NOT coalesce(_download, false) OR l.allow_download)))
    OR (_kind = 'key' AND EXISTS (SELECT 1 FROM public.api_keys k
                    WHERE k.id = _subject AND k.revoked_at IS NULL AND k.owner_id = i.owner_id))
  )
$$;
REVOKE ALL ON FUNCTION public.drive_file_for_ticket(text, uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.drive_file_for_ticket(text, uuid, uuid, boolean) TO service_role;