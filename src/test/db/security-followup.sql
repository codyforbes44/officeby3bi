-- Live check of the database protections behind the December 14 follow-up (migration 0023 and
-- the earlier guards it relies on). Runs inside one block that always ends in an error, so every
-- row it creates is rolled back. The outcome is the text after "ROLLBACK-RESULTS"; every numbered
-- check should read "ok".
DO $$
DECLARE
  a uuid := gen_random_uuid();  -- file owner
  b uuid := gen_random_uuid();  -- person the folder is shared with
  c uuid := gen_random_uuid();  -- unknown account, never created
  adm uuid; f uuid := gen_random_uuid(); fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid();
  sh uuid; lk uuid; em uuid; n int; ok boolean; r text := ''; as_a text; as_b text; pol text;
BEGIN
  as_a := json_build_object('sub', a, 'role', 'authenticated')::text;
  as_b := json_build_object('sub', b, 'role', 'authenticated')::text;
  SELECT user_id INTO adm FROM public.user_roles WHERE role = 'admin' LIMIT 1;

  INSERT INTO public.drive_items(id, owner_id, created_by, kind, name) VALUES (f, a, a, 'folder', 'shared');
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (fa, a, a, f, 'file', 'a.txt', a || '/' || fa);
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (fb, a, b, f, 'file', 'b.txt', a || '/' || fb);
  INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (f, a, b, 'editor') RETURNING id INTO sh;
  INSERT INTO public.drive_links(item_id, owner_id, token_hash, allow_download) VALUES (f, a, md5(random()::text) || md5(random()::text), true) RETURNING id INTO lk;
  INSERT INTO storage.objects(bucket_id, name, owner_id) VALUES ('drive', a || '/' || fa, a::text), ('drive', a || '/' || fb, b::text);
  INSERT INTO public.emails(owner_id, folder, from_address, subject, list_unsubscribe) VALUES (b, 'inbox', 'n@shop.example', 'sys', '<https://shop.example/u>') RETURNING id INTO em;

  SELECT qual INTO pol FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'drive objects read';
  r := r || '1 storage read rule uses the owner-only check=' || CASE WHEN pol LIKE '%drive_object_can_read%' AND pol NOT LIKE '%drive_object_access%' THEN 'ok' ELSE 'FAIL' END || ' | ';

  ---------------------------------------------------------------- as b: shared with, editor
  PERFORM set_config('request.jwt.claims', as_b, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.drive_items WHERE id = fa;
  r := r || '2 shared user still sees the shared file listed=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  -- Storage checks this exact row visibility before it will read a file or sign an address for it.
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'drive' AND name = a || '/' || fa;
  r := r || '3 shared user cannot read or sign a storage address for the owner''s file=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'drive' AND name = a || '/' || fb;
  r := r || '4 editor still reaches the file they uploaded=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  r := r || '5 non-admin asking about the admin, another user and an unknown account gets the same no=' ||
    CASE WHEN NOT public.has_role(coalesce(adm, a), 'admin') AND NOT public.has_role(a, 'admin') AND NOT public.has_role(c, 'admin') AND NOT public.has_role(b, 'admin') THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.user_roles WHERE user_id <> b;
  r := r || '6 no one else''s role rows are readable=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.emails SET list_unsubscribe = '<mailto:victim@elsewhere.test?subject=x>', list_unsubscribe_post = true WHERE id = em;
  SELECT list_unsubscribe = '<https://shop.example/u>' AND NOT list_unsubscribe_post INTO ok FROM public.emails WHERE id = em;
  r := r || '7 account holder cannot edit a stored unsubscribe header=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';
  BEGIN PERFORM public.drive_file_for_ticket('user', a, fa, false); r := r || '8 user calls the file check=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '8 user calls the file check=ok (blocked) | '; END;
  RESET ROLE;

  ---------------------------------------------------------------- signed out
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  SET LOCAL ROLE anon;
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'drive';
  r := r || '9 signed-out caller reads no drive files=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  BEGIN PERFORM public.has_role(coalesce(adm, a), 'admin'); r := r || '10 signed-out admin check=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '10 signed-out admin check=ok (blocked) | '; END;
  BEGIN PERFORM public.has_role(c, 'admin'); r := r || '11 signed-out check of unknown account=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '11 signed-out check of unknown account=ok (blocked the same way) | '; END;
  RESET ROLE;

  ---------------------------------------------------------------- as a: owner
  PERFORM set_config('request.jwt.claims', as_a, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'drive' AND name IN (a || '/' || fa, a || '/' || fb);
  r := r || '12 owner reads both files=' || CASE WHEN n = 2 THEN 'ok' ELSE 'FAIL' END || ' | ';
  DELETE FROM public.drive_shares WHERE id = sh; -- owner removes the share
  RESET ROLE;

  PERFORM set_config('request.jwt.claims', as_b, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM storage.objects WHERE bucket_id = 'drive';
  r := r || '13 after the share is removed the former editor reads nothing, own upload included=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  RESET ROLE;

  ---------------------------------------------------------------- server side: what the file route asks on every request
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', b, fa, false);
  r := r || '14 removed share: file route refuses=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, true);
  r := r || '15 live link: file route serves=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_links SET revoked_at = now() WHERE id = lk;
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, false);
  r := r || '16 revoked link: file route refuses=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_links SET revoked_at = NULL, expires_at = now() - interval '1 second' WHERE id = lk;
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, false);
  r := r || '17 expired link: file route refuses=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', a, fa, true);
  r := r || '18 owner: file route serves=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END;

  RAISE EXCEPTION 'ROLLBACK-RESULTS %', r;
END $$;
