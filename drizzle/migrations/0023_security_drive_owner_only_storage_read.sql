-- Direct storage reads (and therefore self-made storage links of any lifetime) are limited to the
-- file's owner, or the person who uploaded it while they still have edit access. Everyone else
-- opens files only through the app's ticket route, which re-checks access on every request.
CREATE OR REPLACE FUNCTION public.drive_object_can_read(_name text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE _id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RETURN false; END IF;
  BEGIN _id := split_part(_name, '/', 2)::uuid; EXCEPTION WHEN others THEN RETURN false; END;
  RETURN EXISTS (
    SELECT 1 FROM public.drive_items i
    WHERE i.id = _id AND i.storage_path = _name
      AND (i.owner_id = auth.uid()
        OR (i.created_by = auth.uid() AND i.kind = 'file' AND public.drive_can_access(i.id, 'editor'))));
END $function$;

REVOKE ALL ON FUNCTION public.drive_object_can_read(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.drive_object_can_read(text) TO authenticated, service_role;

ALTER POLICY "drive objects read" ON storage.objects
  USING (bucket_id = 'drive' AND public.drive_object_can_read(name));