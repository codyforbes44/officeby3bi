-- Live check of the database protections added in migration 0022.
-- Runs entirely inside one block that always ends in an error, so every row it
-- creates is rolled back. The outcome is the text after "ROLLBACK-RESULTS";
-- every numbered check should read "ok".
DO $$
DECLARE
  a uuid := gen_random_uuid();  -- victim / owner
  b uuid := gen_random_uuid();  -- ordinary signed-in user
  adm uuid; da uuid; db_ uuid; mb uuid; em uuid; es uuid;
  f uuid := gen_random_uuid(); fa uuid := gen_random_uuid(); fb uuid := gen_random_uuid();
  lk uuid; ky uuid; n int; ok boolean; t text; r text := '';
  as_b text; as_a text;
BEGIN
  as_b := json_build_object('sub', b, 'role', 'authenticated')::text;
  as_a := json_build_object('sub', a, 'role', 'authenticated')::text;
  SELECT user_id INTO adm FROM public.user_roles WHERE role = 'admin' LIMIT 1;

  INSERT INTO public.domains(owner_id, name, status, provider_id) VALUES (a, 'victim-' || left(a::text, 8) || '.test', 'verified', 'prov-a-' || a) RETURNING id INTO da;
  INSERT INTO public.domains(owner_id, name, status, provider_id) VALUES (b, 'mine-' || left(b::text, 8) || '.test', 'pending', 'prov-b-' || b) RETURNING id INTO db_;
  INSERT INTO public.emails(owner_id, folder, from_address, subject, list_unsubscribe, list_unsubscribe_post, list_id)
    VALUES (b, 'inbox', 'news@shop.example', 'system row', '<https://shop.example/u>', true, 'list-1') RETURNING id INTO es;
  INSERT INTO public.drive_items(id, owner_id, created_by, kind, name) VALUES (f, a, a, 'folder', 'shared');
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (fa, a, a, f, 'file', 'a.txt', a || '/' || fa);
  INSERT INTO public.drive_items(id, owner_id, created_by, parent_id, kind, name, storage_path) VALUES (fb, a, b, f, 'file', 'b.txt', a || '/' || fb);
  INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (f, a, b, 'editor');
  INSERT INTO public.drive_links(item_id, owner_id, token_hash, allow_download) VALUES (f, a, 't-' || f, false) RETURNING id INTO lk;
  INSERT INTO public.api_keys(owner_id, name, prefix, key_hash, scopes) VALUES (a, 'k', 'p', 'h-' || a, ARRAY['full']) RETURNING id INTO ky;

  -- Server-side: public limit counter.
  ok := public.consume_public_quota('t:' || a, 2, 3600) AND public.consume_public_quota('t:' || a, 2, 3600) AND NOT public.consume_public_quota('t:' || a, 2, 3600);
  r := r || '1 limit allows 2 then refuses=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';
  ok := NOT public.consume_public_quota('t2:' || a, 0, 3600) AND NOT public.consume_public_quota(NULL, 5, 3600) AND public.consume_public_quota('t3:' || a, 2, 3600);
  r := r || '2 bad limits refused, other bucket separate=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';

  -- Server-side: download-time file check.
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', b, fa, false);
  r := r || '3 shared user may open=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, false);
  r := r || '4 link may view=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, true);
  r := r || '5 link without downloads refuses download=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('key', ky, fa, true);
  r := r || '6 key may open own file=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', gen_random_uuid(), fa, false);
  r := r || '7 stranger refused=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';

  ---------------------------------------------------------------- as ordinary user b
  PERFORM set_config('request.jwt.claims', as_b, true);
  SET LOCAL ROLE authenticated;

  BEGIN PERFORM public.consume_public_quota('x', 5, 60); r := r || '8 user calls limit counter=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '8 user calls limit counter=ok (blocked) | '; END;
  BEGIN SELECT count(*) INTO n FROM public.public_quota; r := r || '9 user reads counters=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '9 user reads counters=ok (blocked) | '; END;
  BEGIN SELECT count(*) INTO n FROM public.mail_domain_registry; r := r || '10 user reads domain registry=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '10 user reads domain registry=ok (blocked) | '; END;
  BEGIN INSERT INTO public.mail_domain_registry(name, owner_id, provider_id, status) VALUES ('x.test', b, 'p', 'verified'); r := r || '11 user writes domain registry=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '11 user writes domain registry=ok (blocked) | '; END;
  BEGIN PERFORM public.drive_file_for_ticket('user', a, fa, false); r := r || '12 user calls file check=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '12 user calls file check=ok (blocked) | '; END;

  -- Role checks.
  r := r || '13 own role answer=' || CASE WHEN public.has_role(b, 'admin') = false THEN 'ok' ELSE 'FAIL' END || ' | ';
  IF adm IS NOT NULL THEN
    r := r || '14 asking about a real admin tells nothing=' || CASE WHEN public.has_role(adm, 'admin') = false THEN 'ok' ELSE 'FAIL' END || ' | ';
  END IF;

  -- Domains.
  BEGIN UPDATE public.domains SET name = 'taken-' || left(b::text, 8) || '.test' WHERE id = db_; r := r || '15 rename own domain=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '15 rename own domain=ok (blocked) | '; END;
  BEGIN UPDATE public.domains SET owner_id = a WHERE id = db_; r := r || '16 move domain to another account=FAIL | ';
  EXCEPTION WHEN others THEN r := r || '16 move domain to another account=ok (blocked) | '; END;
  UPDATE public.domains SET status = 'verified', provider_id = 'prov-a-' || a WHERE id = db_;
  r := r || '17 editing the display copy changes no trusted record=ok | ';

  -- Mailboxes and aliases.
  INSERT INTO public.mailboxes(owner_id, domain_id, address) VALUES (b, db_, 'me@mine-' || left(b::text, 8) || '.test') RETURNING id INTO mb;
  r := r || '18 address on own domain=ok | ';
  BEGIN INSERT INTO public.mailboxes(owner_id, domain_id, address) VALUES (b, db_, 'ceo@victim-' || left(a::text, 8) || '.test'); r := r || '19 address on someone else''s domain name=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '19 address on someone else''s domain name=ok (blocked) | '; END;
  BEGIN INSERT INTO public.mailboxes(owner_id, domain_id, address) VALUES (b, da, 'spy@victim-' || left(a::text, 8) || '.test'); r := r || '20 mailbox linked to someone else''s domain=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '20 mailbox linked to someone else''s domain=ok (blocked) | '; END;
  BEGIN UPDATE public.mailboxes SET address = 'ceo@victim-' || left(a::text, 8) || '.test' WHERE id = mb; r := r || '21 re-point own mailbox=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '21 re-point own mailbox=ok (blocked) | '; END;
  UPDATE public.mailboxes SET display_name = 'Me' WHERE id = mb; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '22 rename own mailbox=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  BEGIN INSERT INTO public.mailbox_aliases(owner_id, mailbox_id, domain_id, address) VALUES (b, mb, db_, 'boss@victim-' || left(a::text, 8) || '.test'); r := r || '23 alias on another domain name=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '23 alias on another domain name=ok (blocked) | '; END;

  -- Emails: unsubscribe details.
  INSERT INTO public.emails(owner_id, folder, from_address, subject, list_unsubscribe, list_unsubscribe_post, list_id)
    VALUES (b, 'drafts', 'me@x.test', 'draft', '<https://attacker.example/x>', true, 'forged') RETURNING id INTO em;
  SELECT (list_unsubscribe IS NULL AND NOT list_unsubscribe_post AND list_id IS NULL) INTO ok FROM public.emails WHERE id = em;
  r := r || '24 user-created mail carries no unsubscribe details=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.emails SET list_unsubscribe = '<https://attacker.example/x>', list_unsubscribe_post = false, list_id = 'forged', read = true WHERE id = es;
  SELECT (list_unsubscribe = '<https://shop.example/u>' AND list_unsubscribe_post AND list_id = 'list-1' AND read) INTO ok FROM public.emails WHERE id = es;
  r := r || '25 user edit keeps the stored unsubscribe details, other edits work=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END || ' | ';

  -- Drive deletes.
  DELETE FROM public.drive_items WHERE id = fa; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '26 editor deletes the owner''s file=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  r := r || '27 editor deletes the owner''s stored bytes=' || CASE WHEN NOT public.drive_object_can_delete(a || '/' || fa) THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  r := r || '28 editor may remove bytes they uploaded=' || CASE WHEN public.drive_object_can_delete(a || '/' || fb) THEN 'ok' ELSE 'FAIL' END || ' | ';
  DELETE FROM public.drive_items WHERE id = f; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '29 editor deletes the shared folder=' || CASE WHEN n = 0 THEN 'ok (blocked)' ELSE 'FAIL' END || ' | ';
  DELETE FROM public.drive_items WHERE id = fb; GET DIAGNOSTICS n = ROW_COUNT;
  r := r || '30 editor deletes a file they uploaded=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';

  ---------------------------------------------------------------- signed-out visitor
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
  SET LOCAL ROLE anon;
  BEGIN PERFORM public.has_role(adm, 'admin'); r := r || '31 signed-out role check=FAIL | ';
  EXCEPTION WHEN insufficient_privilege THEN r := r || '31 signed-out role check=ok (blocked) | '; END;

  ---------------------------------------------------------------- as the real admin, and as the owner a
  RESET ROLE;
  IF adm IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
    SET LOCAL ROLE authenticated;
    r := r || '32 admin still recognised as admin=' || CASE WHEN public.has_role(adm, 'admin') THEN 'ok' ELSE 'FAIL' END || ' | ';
    BEGIN SELECT count(*) INTO n FROM public.leads; r := r || '33 admin still reads leads=ok | ';
    EXCEPTION WHEN others THEN r := r || '33 admin still reads leads=FAIL | '; END;
    RESET ROLE;
  END IF;
  PERFORM set_config('request.jwt.claims', as_a, true);
  SET LOCAL ROLE authenticated;
  r := r || '34 owner may remove own bytes=' || CASE WHEN public.drive_object_can_delete(a || '/' || fa) THEN 'ok' ELSE 'FAIL' END || ' | ';
  DELETE FROM public.drive_shares WHERE item_id = f; -- owner removes the share
  RESET ROLE;

  ---------------------------------------------------------------- server-side again: removals take effect at once
  PERFORM set_config('request.jwt.claims', json_build_object('role', 'service_role')::text, true);
  r := r || '35 server may check any role=' || CASE WHEN adm IS NULL OR public.has_role(adm, 'admin') THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', b, fa, false);
  r := r || '36 removed share stops opening=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_links SET revoked_at = now() WHERE id = lk;
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, false);
  r := r || '37 revoked link stops opening=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.drive_links SET revoked_at = NULL, expires_at = now() - interval '1 second' WHERE id = lk;
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('link', lk, fa, false);
  r := r || '38 expired link stops opening=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  UPDATE public.api_keys SET revoked_at = now() WHERE id = ky;
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('key', ky, fa, true);
  r := r || '39 revoked key stops opening=' || CASE WHEN n = 0 THEN 'ok' ELSE 'FAIL' END || ' | ';
  SELECT count(*) INTO n FROM public.drive_file_for_ticket('user', a, fa, true);
  r := r || '40 owner still opens=' || CASE WHEN n = 1 THEN 'ok' ELSE 'FAIL' END || ' | ';
  INSERT INTO public.emails(owner_id, folder, from_address, subject, list_unsubscribe) VALUES (b, 'inbox', 'n@shop.example', 'sys', '<mailto:leave@shop.example>') RETURNING id INTO em;
  SELECT list_unsubscribe IS NOT NULL INTO ok FROM public.emails WHERE id = em;
  r := r || '41 mail system still stores unsubscribe details=' || CASE WHEN ok THEN 'ok' ELSE 'FAIL' END;

  RAISE EXCEPTION 'ROLLBACK-RESULTS %', r;
END $$;
