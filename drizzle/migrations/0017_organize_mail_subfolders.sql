CREATE OR REPLACE FUNCTION public.apply_mail_organization(_moves jsonb, _categories jsonb) RETURNS jsonb LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
 _uid uuid := auth.uid(); _move jsonb; _assignment jsonb; _category_id uuid; _moved integer := 0; _categorized integer := 0; _target text;
BEGIN
 IF _uid IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
 FOR _move IN SELECT value FROM jsonb_array_elements(COALESCE(_moves, '[]'::jsonb)) LOOP
  _target := _move->>'folder';
  IF _target IN ('inbox', 'archive', 'spam', 'trash') THEN
   UPDATE public.emails SET folder = _target::public.mail_folder, custom_folder_id = NULL WHERE id = (_move->>'email_id')::uuid AND owner_id = _uid AND folder NOT IN ('sent', 'drafts');
  ELSE
   IF NOT EXISTS (SELECT 1 FROM public.mail_folders WHERE id = _target::uuid AND owner_id = _uid) THEN RAISE EXCEPTION 'Destination folder not found'; END IF;
   UPDATE public.emails SET folder = 'inbox', custom_folder_id = _target::uuid WHERE id = (_move->>'email_id')::uuid AND owner_id = _uid AND folder NOT IN ('sent', 'drafts');
  END IF;
  _moved := _moved + CASE WHEN FOUND THEN 1 ELSE 0 END;
 END LOOP;
 FOR _assignment IN SELECT value FROM jsonb_array_elements(COALESCE(_categories, '[]'::jsonb)) LOOP
  IF EXISTS (SELECT 1 FROM public.emails WHERE id = (_assignment->>'email_id')::uuid AND owner_id = _uid) THEN
   INSERT INTO public.mail_categories(owner_id, name) VALUES (_uid, left(trim(_assignment->>'category'), 40)) ON CONFLICT(owner_id, name) DO UPDATE SET name = EXCLUDED.name RETURNING id INTO _category_id;
   INSERT INTO public.email_category_assignments(email_id, category_id, owner_id) VALUES ((_assignment->>'email_id')::uuid, _category_id, _uid) ON CONFLICT(email_id, category_id) DO NOTHING;
   _categorized := _categorized + 1;
  END IF;
 END LOOP;
 RETURN jsonb_build_object('moved', _moved, 'categorized', _categorized);
END $$;
GRANT EXECUTE ON FUNCTION public.apply_mail_organization(jsonb, jsonb) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.apply_mail_organization(jsonb, jsonb) FROM anon;