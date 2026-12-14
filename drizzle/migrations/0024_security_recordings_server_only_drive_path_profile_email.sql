-- 1. Recordings: the host reads their own rows; only the server writes them.
DROP POLICY IF EXISTS "owner reads recordings" ON public.meeting_recordings;
CREATE POLICY "owner reads own recordings" ON public.meeting_recordings
  FOR SELECT TO authenticated USING (owner_id = (SELECT auth.uid()));
REVOKE ALL ON public.meeting_recordings FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.meeting_recordings FROM authenticated;
GRANT SELECT ON public.meeting_recordings TO authenticated;
GRANT ALL ON public.meeting_recordings TO service_role;

-- 2. Drive: a signed-in caller's new file lives in its owner's own storage area and is recorded as theirs.
CREATE OR REPLACE FUNCTION public.drive_items_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _powner uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.owner_id := OLD.owner_id;
    NEW.created_by := OLD.created_by;
    NEW.kind := OLD.kind;
    NEW.storage_path := OLD.storage_path;
    NEW.updated_at := now();
  ELSIF auth.uid() IS NOT NULL THEN
    NEW.created_by := auth.uid();
    IF NEW.storage_path IS NOT NULL AND NEW.storage_path <> NEW.owner_id::text || '/' || NEW.id::text THEN
      RAISE EXCEPTION 'Invalid file location';
    END IF;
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
END $function$;

-- 3. Profiles: the address on a profile is the sign-in address; account holders can't set it.
--    Drive sharing finds the recipient by this address, so it must not be self-declared.
CREATE OR REPLACE FUNCTION public.profiles_email_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF; -- server and sign-up
  IF TG_OP = 'UPDATE' THEN
    NEW.email := OLD.email;
  ELSE
    NEW.email := (SELECT u.email FROM auth.users u WHERE u.id = NEW.id);
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.profiles_email_guard() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS profiles_email_guard ON public.profiles;
CREATE TRIGGER profiles_email_guard BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.profiles_email_guard();