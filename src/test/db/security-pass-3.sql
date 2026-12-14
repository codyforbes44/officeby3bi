-- Live check of the database protections behind the third December 14 pass (migration 0024 and
-- the Drive rules it relies on). Runs inside one block that always ends in an error, so every
-- row it creates is rolled back. The outcome is the text after "ROLLBACK-RESULTS"; every numbered
-- check should read "ok".
DO $$
DECLARE
  a uuid := gen_random_uuid();  -- file owner
  b uuid := gen_random_uuid();  -- view-only person
  e uuid := gen_random_uuid();  -- editor
  u uuid;                       -- an existing account, used only for rows that must point at one
  f uuid := gen_random_uuid(); sub uuid := gen_random_uuid(); fa uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  mt uuid; rc uuid; n int; ok boolean; r text := ''; as_a text; as_b text; as_e text; as_u text; t text;
BEGIN
  as_a := json_build_object('sub', a, 'role', 'authenticated')::text;
  as_b := json_build_object('sub', b, 'role', 'authenticated')::text;
  as_e := json_build_object('sub', e, 'role', 'authenticated')::text;
  SELECT id INTO u FROM auth.users ORDER BY created_at LIMIT 1;
  as_u := json_build_object('sub', u, 'role', 'authenticated')::text;

  INSERT INTO public.profiles(id, email) VALUES (a, 'owner@check.invalid'), (b, 'viewer@check.invalid'), (e, 'editor@check.invalid');
  INSERT INTO public.drive_items(id, owner_id, created_by, kind, name) VALUES (f, a, a, 'folder', 'shared');
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name) VALUES (sub, a, a, f, 'folder', 'inner');
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (fa, a, a, sub, 'file', 'a.txt', a || '/' || fa);
  INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (f, a, b, 'viewer'), (f, a, e, 'editor');
  INSERT INTO storage.objects(bucket_id, name, owner_id) VALUES ('drive', a || '/' || fa, a::text);

  ---------------------------------------------------------------- as b: view-only on the folder (file sits in an inner folder, so the share is inherited)
  PERFORM set_config('request.jwt.claims', as_b, true);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO n FROM public.drive_items WHERE id IN (f, sub, fa);
  r := r || '1 viewer sees the shared folder and what is inside=' || CASE WHEN n = 3 THEN 'ok' ELSE 'FAIL' END || ' | ';
  BEGIN INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (x, a, b, f, 'file', 'new.txt', a || '/' || x);
    r := r || '2 viewer adds a file to the shared folder=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '2 viewer adds a file to the shared folder=ok (blocked) | '; END;
  BEGIN INSERT INTO public.drive_items(owner_id, created_by, parent_id, kind, name) VALUES (a, b, sub, 'folder', 'new');
    r := r || '3 viewer adds a folder inside an inherited folder=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '3 viewer adds a folder inside an inherited folder=ok (blocked) | '; END;
  BEGIN INSERT INTO public.drive_items(owner_id, created_by, kind, name) VALUES (a, b, 'file', 'top.txt');
    r := r || '4 viewer adds a top-level file to the owner''s Drive=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '4 viewer adds a top-level file to the owner''s Drive=ok (blocked) | '; END;
  BEGIN INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name) VALUES (gen_random_uuid(), b, b, f, 'file', 'mine.txt');
    r := r || '5 viewer adds their own file under the shared folder=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '5 viewer adds their own file under the shared folder=ok (blocked) | '; END;
  UPDATE public.drive_items SET name = 'renamed' WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '6 viewer renames=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_items SET trashed_at = now() WHERE id IN (f, sub, fa); GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '7 viewer trashes=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_items SET parent_id = f WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '8 viewer moves=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_items SET starred = true, size = 1, mime = 'x/y' WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '9 viewer stars or edits details=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  DELETE FROM public.drive_items WHERE id IN (f, sub, fa); GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '10 viewer deletes=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  BEGIN INSERT INTO storage.objects(bucket_id, name, owner_id) VALUES ('drive', a || '/' || gen_random_uuid(), b::text);
    r := r || '11 viewer uploads bytes into the owner''s storage=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '11 viewer uploads bytes into the owner''s storage=ok (blocked) | '; END;
  UPDATE storage.objects SET metadata = '{}'::jsonb WHERE bucket_id = 'drive' AND name = a || '/' || fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '12 viewer overwrites the stored file=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  -- Storage refuses raw deletes in SQL, so this asks the same rule the storage delete policy asks.
  SELECT public.drive_object_can_delete(a || '/' || fa) INTO ok;
  r := r || '13 viewer deletes the stored file=' || CASE WHEN NOT ok THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  BEGIN INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (fa, a, b, 'editor');
    r := r || '14 viewer shares the file onward or upgrades themselves=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '14 viewer shares the file onward or upgrades themselves=ok (blocked) | '; END;
  BEGIN INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (fa, b, b, 'editor');
    r := r || '15 viewer issues a share in their own name=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '15 viewer issues a share in their own name=ok (blocked) | '; END;
  UPDATE public.drive_shares SET role = 'editor' WHERE user_id = b; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '16 viewer raises their own role=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  BEGIN INSERT INTO public.drive_links(item_id, owner_id, token_hash, allow_download) VALUES (fa, b, md5(random()::text) || md5(random()::text), true);
    r := r || '17 viewer creates a public link=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '17 viewer creates a public link=ok (blocked) | '; END;
  BEGIN INSERT INTO public.drive_items(id, owner_id, created_by, kind, name, storage_path) VALUES (x, b, b, 'file', 'mine.txt', a || '/' || x);
    r := r || '18 own file pointed at another account''s storage area=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '18 own file pointed at another account''s storage area=ok (blocked) | '; END;
  x := gen_random_uuid();
  BEGIN INSERT INTO public.drive_items(id, owner_id, created_by, kind, name, storage_path) VALUES (x, b, b, 'file', 'mine.txt', b || '/' || x);
    INSERT INTO storage.objects(bucket_id, name, owner_id) VALUES ('drive', b || '/' || x, b::text);
    r := r || '19 anyone still adds and uploads files in their own Drive=ok | ';
  EXCEPTION WHEN others THEN r := r || '19 anyone still adds and uploads files in their own Drive=FAIL ' || SQLERRM || ' | '; END;
  -- profile address
  UPDATE public.profiles SET email = 'owner@check.invalid', display_name = 'B' WHERE id = b;
  SELECT email = 'viewer@check.invalid' AND display_name = 'B' INTO ok FROM public.profiles WHERE id = b;
  r := r || '20 account holder cannot change the address shares are sent to (other details still save)=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';
  RESET ROLE;

  ---------------------------------------------------------------- as e: editor
  PERFORM set_config('request.jwt.claims', as_e, true);
  SET LOCAL ROLE authenticated;
  x := gen_random_uuid();
  BEGIN
    INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (x, a, e, sub, 'file', 'e.txt', a || '/' || x);
    INSERT INTO storage.objects(bucket_id, name, owner_id) VALUES ('drive', a || '/' || x, e::text);
    UPDATE public.drive_items SET name = 'renamed.txt' WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
    r := r || '21 editor adds a file, uploads it and renames=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  EXCEPTION WHEN others THEN r := r || '21 editor adds a file, uploads it and renames=FAIL ' || SQLERRM || ' | '; END;
  DELETE FROM public.drive_items WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '22 editor permanently deletes the owner''s file=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  RESET ROLE;

  ---------------------------------------------------------------- as a: owner
  PERFORM set_config('request.jwt.claims', as_a, true);
  SET LOCAL ROLE authenticated;
  UPDATE public.drive_items SET trashed_at = now() WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '23 owner trashes their file=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  RESET ROLE;

  ---------------------------------------------------------------- recordings: account holders read, only the server writes
  IF u IS NOT NULL THEN
    INSERT INTO public.meetings(owner_id, code, title) VALUES (u, 'chk-' || md5(random()::text), 'check') RETURNING id INTO mt;
    INSERT INTO public.meeting_recordings(meeting_id, owner_id, egress_id, status) VALUES (mt, u, 'EG_' || md5(random()::text), 'active') RETURNING id INTO rc;
    PERFORM set_config('request.jwt.claims', as_u, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO n FROM public.meeting_recordings WHERE id = rc;
    r := r || '24 host sees their recording=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
    BEGIN INSERT INTO public.meeting_recordings(meeting_id, owner_id, egress_id, status) VALUES (mt, u, 'EG_' || md5(random()::text), 'active');
      r := r || '25 account holder writes a recording entry directly=FAIL | ';
    EXCEPTION WHEN others THEN r := r || '25 account holder writes a recording entry directly=ok (blocked) | '; END;
    BEGIN UPDATE public.meeting_recordings SET status = 'active', drive_item_id = NULL, egress_id = 'EG_other' WHERE id = rc; GET DIAGNOSTICS n = ROW_COUNT;
      r := r || '26 account holder re-opens or re-points a recording entry=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
    EXCEPTION WHEN others THEN r := r || '26 account holder re-opens or re-points a recording entry=ok (blocked) | '; END;
    BEGIN DELETE FROM public.meeting_recordings WHERE id = rc; GET DIAGNOSTICS n = ROW_COUNT;
      r := r || '27 account holder deletes a recording entry=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
    EXCEPTION WHEN others THEN r := r || '27 account holder deletes a recording entry=ok (blocked) | '; END;
    RESET ROLE;
    PERFORM set_config('request.jwt.claims', as_b, true);
    SET LOCAL ROLE authenticated;
    SELECT count(*) INTO n FROM public.meeting_recordings;
    r := r || '28 another account sees no recordings=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
    RESET ROLE;
  END IF;

  ---------------------------------------------------------------- server side
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  UPDATE public.profiles SET email = 'moved@check.invalid' WHERE id = b;
  SELECT email INTO t FROM public.profiles WHERE id = b;
  r := r || '29 the server can still correct a profile address=' || CASE WHEN t = 'moved@check.invalid' THEN 'ok' ELSE 'FAIL' END;

  RAISE EXCEPTION 'ROLLBACK-RESULTS %', r;
END $$;
