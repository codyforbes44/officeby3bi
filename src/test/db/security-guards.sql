-- Live check of the database protections added in migration 0021.
-- Runs entirely inside one block that always ends in an error, so every row it
-- creates is rolled back. The outcome is the text after "ROLLBACK-RESULTS".
DO $$
DECLARE
  a uuid := gen_random_uuid();  -- victim
  b uuid := gen_random_uuid();  -- ordinary signed-in user
  ia uuid; ib uuid; sh uuid; lk uuid; n int; r text := '';
BEGIN
  INSERT INTO public.drive_items(owner_id, created_by, kind, name) VALUES (a, a, 'file', 'a.txt') RETURNING id INTO ia;
  INSERT INTO public.drive_items(owner_id, created_by, kind, name) VALUES (b, b, 'file', 'b.txt') RETURNING id INTO ib;
  INSERT INTO public.drive_links(item_id, owner_id, token_hash) VALUES (ib, b, 't-' || ib) RETURNING id INTO lk;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (ib, b, a, 'viewer') RETURNING id INTO sh;
  r := r || '1 own-item share insert=ok | ';

  BEGIN
    UPDATE public.drive_shares SET item_id = ia, user_id = b, role = 'editor' WHERE id = sh;
    GET DIAGNOSTICS n = ROW_COUNT; r := r || '2 retarget share=ALLOWED rows ' || n || ' | ';
  EXCEPTION WHEN others THEN r := r || '2 retarget share=blocked (' || SQLERRM || ') | '; END;

  BEGIN
    INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (ia, b, b, 'editor');
    r := r || '3 share someone else''s item=ALLOWED | ';
  EXCEPTION WHEN others THEN r := r || '3 share someone else''s item=blocked (' || SQLERRM || ') | '; END;

  UPDATE public.drive_shares SET role = 'editor' WHERE id = sh;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || '4 owner changes role rows=' || n || ' | ';

  r := r || '5 attacker can read victim item=' || public.drive_can_access(ia, 'viewer') || ' | ';

  BEGIN
    UPDATE public.drive_links SET item_id = ia WHERE id = lk;
    GET DIAGNOSTICS n = ROW_COUNT; r := r || '6 retarget link=ALLOWED rows ' || n || ' | ';
  EXCEPTION WHEN others THEN r := r || '6 retarget link=blocked (' || SQLERRM || ') | '; END;

  UPDATE public.drive_links SET revoked_at = now() WHERE id = lk;
  GET DIAGNOSTICS n = ROW_COUNT; r := r || '7 owner revokes link rows=' || n || ' | ';

  BEGIN
    PERFORM public.consume_service_quota(b, 'maps_search', 1000000, 1000000);
    r := r || '8 user calls quota function=ALLOWED | ';
  EXCEPTION WHEN others THEN r := r || '8 user calls quota function=blocked (' || SQLERRM || ') | '; END;

  BEGIN
    INSERT INTO public.service_usage(user_id, service, window_start, calls) VALUES (b, 'maps_search', now(), -999);
    r := r || '9 user writes usage counter=ALLOWED | ';
  EXCEPTION WHEN others THEN r := r || '9 user writes usage counter=blocked (' || SQLERRM || ') | '; END;

  RESET ROLE;
  -- An untrusted row planted by a privileged mistake must still grant nothing.
  ALTER TABLE public.drive_shares DISABLE TRIGGER drive_shares_guard;
  INSERT INTO public.drive_shares(item_id, owner_id, user_id, role) VALUES (ia, b, b, 'editor');
  ALTER TABLE public.drive_shares ENABLE TRIGGER drive_shares_guard;
  SET LOCAL ROLE authenticated;
  r := r || '10 planted foreign share grants access=' || public.drive_can_access(ia, 'viewer') || ' | ';
  RESET ROLE;

  r := r || '11 quota limit 2: ' || public.consume_service_quota(a, 't', 2, 10) || ',' || public.consume_service_quota(a, 't', 2, 10)
        || ',' || public.consume_service_quota(a, 't', 2, 10) || ' other user=' || public.consume_service_quota(b, 't', 2, 10)
        || ' daily cap 1: ' || public.consume_service_quota(a, 'd', 50, 1) || ',' || public.consume_service_quota(a, 'd', 50, 1);

  RAISE EXCEPTION 'ROLLBACK-RESULTS %', r;
END $$;
