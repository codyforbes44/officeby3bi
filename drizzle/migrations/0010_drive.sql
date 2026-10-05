CREATE TABLE public.drive_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  created_by uuid NOT NULL DEFAULT auth.uid(),
  parent_id uuid REFERENCES public.drive_items(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'file' CHECK (kind IN ('file','folder')),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 255),
  mime text,
  size bigint NOT NULL DEFAULT 0,
  storage_path text,
  starred boolean NOT NULL DEFAULT false,
  trashed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX drive_items_parent_idx ON public.drive_items(parent_id);
CREATE INDEX drive_items_owner_idx ON public.drive_items(owner_id, updated_at DESC);

CREATE TABLE public.drive_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.drive_items(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role text NOT NULL DEFAULT 'viewer' CHECK (role IN ('viewer','editor')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, user_id)
);
CREATE INDEX drive_shares_user_idx ON public.drive_shares(user_id);

CREATE TABLE public.drive_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.drive_items(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  password_hash text,
  expires_at timestamptz,
  allow_download boolean NOT NULL DEFAULT true,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.drive_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.drive_shares TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.drive_links TO authenticated;
GRANT ALL ON public.drive_items, public.drive_shares, public.drive_links TO service_role;

CREATE OR REPLACE FUNCTION public.drive_can_access(_item uuid, _min text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH RECURSIVE anc(id, parent_id, owner_id, depth) AS (
    SELECT id, parent_id, owner_id, 0 FROM public.drive_items WHERE id = _item
    UNION ALL
    SELECT d.id, d.parent_id, d.owner_id, a.depth + 1 FROM public.drive_items d JOIN anc a ON d.id = a.parent_id WHERE a.depth < 64
  )
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM anc WHERE owner_id = auth.uid())
    OR EXISTS (SELECT 1 FROM public.drive_shares s JOIN anc ON s.item_id = anc.id
               WHERE s.user_id = auth.uid() AND (_min = 'viewer' OR s.role = 'editor'))
  )
$$;

CREATE OR REPLACE FUNCTION public.drive_object_access(_name text, _min text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  BEGIN _id := split_part(_name, '/', 2)::uuid; EXCEPTION WHEN others THEN RETURN false; END;
  RETURN EXISTS (SELECT 1 FROM public.drive_items WHERE id = _id AND storage_path = _name)
     AND public.drive_can_access(_id, _min);
END $$;

-- All files/folders under a root (inclusive); RLS of the caller applies.
CREATE OR REPLACE FUNCTION public.drive_subtree(_root uuid)
RETURNS TABLE(id uuid, parent_id uuid, kind text, name text, storage_path text, size bigint)
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH RECURSIVE t AS (
    SELECT i.id, i.parent_id, i.kind, i.name, i.storage_path, i.size, 0 AS depth FROM public.drive_items i WHERE i.id = _root
    UNION ALL
    SELECT c.id, c.parent_id, c.kind, c.name, c.storage_path, c.size, t.depth + 1 FROM public.drive_items c JOIN t ON c.parent_id = t.id WHERE t.depth < 64
  ) SELECT id, parent_id, kind, name, storage_path, size FROM t
$$;

CREATE OR REPLACE FUNCTION public.drive_items_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _powner uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.owner_id := OLD.owner_id;
    NEW.created_by := OLD.created_by;
    NEW.kind := OLD.kind;
    NEW.storage_path := OLD.storage_path;
    NEW.updated_at := now();
  END IF;
  IF NEW.parent_id IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.parent_id IS DISTINCT FROM OLD.parent_id) THEN
    SELECT owner_id INTO _powner FROM public.drive_items WHERE id = NEW.parent_id AND kind = 'folder';
    IF _powner IS NULL OR _powner <> NEW.owner_id THEN RAISE EXCEPTION 'Invalid destination folder'; END IF;
    IF auth.uid() IS NOT NULL AND NOT public.drive_can_access(NEW.parent_id, 'editor') THEN RAISE EXCEPTION 'No edit access to that folder'; END IF;
    IF TG_OP = 'UPDATE' AND EXISTS (SELECT 1 FROM public.drive_subtree(NEW.id) s WHERE s.id = NEW.parent_id) THEN
      RAISE EXCEPTION 'Can''t move a folder into itself';
    END IF;
  ELSIF TG_OP = 'UPDATE' AND NEW.parent_id IS NULL AND OLD.parent_id IS NOT NULL AND auth.uid() IS DISTINCT FROM NEW.owner_id AND auth.uid() IS NOT NULL THEN
    RAISE EXCEPTION 'Only the owner can move items to the top level';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER drive_items_guard BEFORE INSERT OR UPDATE ON public.drive_items FOR EACH ROW EXECUTE FUNCTION public.drive_items_guard();

ALTER TABLE public.drive_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_shares ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drive_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "drive items read" ON public.drive_items FOR SELECT TO authenticated USING (public.drive_can_access(id, 'viewer'));
CREATE POLICY "drive items insert" ON public.drive_items FOR INSERT TO authenticated WITH CHECK (
  (parent_id IS NULL AND owner_id = auth.uid()) OR (parent_id IS NOT NULL AND public.drive_can_access(parent_id, 'editor'))
);
CREATE POLICY "drive items update" ON public.drive_items FOR UPDATE TO authenticated USING (public.drive_can_access(id, 'editor')) WITH CHECK (public.drive_can_access(id, 'editor'));
CREATE POLICY "drive items delete" ON public.drive_items FOR DELETE TO authenticated USING (public.drive_can_access(id, 'editor'));

CREATE POLICY "drive shares read" ON public.drive_shares FOR SELECT TO authenticated USING (owner_id = auth.uid() OR user_id = auth.uid());
CREATE POLICY "drive shares delete" ON public.drive_shares FOR DELETE TO authenticated USING (owner_id = auth.uid() OR user_id = auth.uid());
CREATE POLICY "drive shares update" ON public.drive_shares FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "drive shares insert" ON public.drive_shares FOR INSERT TO authenticated WITH CHECK (
  owner_id = auth.uid() AND EXISTS (SELECT 1 FROM public.drive_items i WHERE i.id = item_id AND i.owner_id = auth.uid())
);
CREATE POLICY "drive links owner" ON public.drive_links FOR SELECT TO authenticated USING (owner_id = auth.uid());
CREATE POLICY "drive links owner update" ON public.drive_links FOR UPDATE TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE POLICY "drive links owner delete" ON public.drive_links FOR DELETE TO authenticated USING (owner_id = auth.uid());

CREATE POLICY "drive objects read" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'drive' AND public.drive_object_access(name, 'viewer'));
CREATE POLICY "drive objects insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'drive' AND public.drive_object_access(name, 'editor'));
CREATE POLICY "drive objects delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'drive' AND public.drive_object_access(name, 'editor'));