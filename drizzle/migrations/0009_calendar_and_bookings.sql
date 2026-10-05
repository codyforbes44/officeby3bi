CREATE TABLE public.calendars (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  color text NOT NULL DEFAULT '#a3e635',
  visible boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendars TO authenticated;
GRANT ALL ON public.calendars TO service_role;
ALTER TABLE public.calendars ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own calendars" ON public.calendars FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

CREATE TABLE public.booking_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  color text NOT NULL DEFAULT '#a3e635',
  time_zone text NOT NULL DEFAULT 'America/Chicago',
  mailbox_id uuid REFERENCES public.mailboxes(id) ON DELETE SET NULL,
  calendar_id uuid REFERENCES public.calendars(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT booking_pages_slug_format CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$')
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_pages TO authenticated;
GRANT ALL ON public.booking_pages TO service_role;
ALTER TABLE public.booking_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own booking pages" ON public.booking_pages FOR ALL TO authenticated USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id
    AND (mailbox_id IS NULL OR EXISTS (SELECT 1 FROM public.mailboxes m WHERE m.id = mailbox_id AND m.owner_id = auth.uid()))
    AND (calendar_id IS NULL OR EXISTS (SELECT 1 FROM public.calendars c WHERE c.id = calendar_id AND c.owner_id = auth.uid())));

CREATE TABLE public.booking_event_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  page_id uuid NOT NULL REFERENCES public.booking_pages(id) ON DELETE CASCADE,
  slug text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  duration_min integer NOT NULL DEFAULT 30 CHECK (duration_min BETWEEN 5 AND 720),
  location_kind text NOT NULL DEFAULT 'phone' CHECK (location_kind IN ('phone','in_person','video','none')),
  location_detail text NOT NULL DEFAULT '',
  buffer_min integer NOT NULL DEFAULT 0 CHECK (buffer_min BETWEEN 0 AND 240),
  min_notice_min integer NOT NULL DEFAULT 240 CHECK (min_notice_min BETWEEN 0 AND 43200),
  max_days_ahead integer NOT NULL DEFAULT 60 CHECK (max_days_ahead BETWEEN 1 AND 365),
  daily_limit integer CHECK (daily_limit IS NULL OR daily_limit > 0),
  questions jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (page_id, slug)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.booking_event_types TO authenticated;
GRANT ALL ON public.booking_event_types TO service_role;
ALTER TABLE public.booking_event_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own event types" ON public.booking_event_types FOR ALL TO authenticated USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM public.booking_pages p WHERE p.id = page_id AND p.owner_id = auth.uid()));

CREATE TABLE public.availability_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  page_id uuid NOT NULL REFERENCES public.booking_pages(id) ON DELETE CASCADE,
  weekday smallint CHECK (weekday BETWEEN 0 AND 6),
  on_date date,
  start_time time,
  end_time time,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT availability_kind CHECK ((weekday IS NULL) <> (on_date IS NULL)),
  CONSTRAINT availability_times CHECK ((start_time IS NULL AND end_time IS NULL AND on_date IS NOT NULL) OR (start_time < end_time))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.availability_rules TO authenticated;
GRANT ALL ON public.availability_rules TO service_role;
ALTER TABLE public.availability_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own availability" ON public.availability_rules FOR ALL TO authenticated USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM public.booking_pages p WHERE p.id = page_id AND p.owner_id = auth.uid()));

CREATE TABLE public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  page_id uuid NOT NULL REFERENCES public.booking_pages(id) ON DELETE CASCADE,
  event_type_id uuid REFERENCES public.booking_event_types(id) ON DELETE SET NULL,
  guest_name text NOT NULL,
  guest_email text NOT NULL,
  guest_phone text,
  notes text,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  time_zone text NOT NULL DEFAULT 'UTC',
  status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled')),
  manage_token_hash text NOT NULL UNIQUE,
  reminder_sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_at < end_at)
);
CREATE INDEX bookings_page_time ON public.bookings (page_id, start_at);
GRANT SELECT, UPDATE, DELETE ON public.bookings TO authenticated;
GRANT ALL ON public.bookings TO service_role;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own bookings select" ON public.bookings FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "own bookings update" ON public.bookings FOR UPDATE TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "own bookings delete" ON public.bookings FOR DELETE TO authenticated USING (auth.uid() = owner_id);

CREATE TABLE public.calendar_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  calendar_id uuid NOT NULL REFERENCES public.calendars(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  all_day boolean NOT NULL DEFAULT false,
  rrule text,
  color text,
  guests text[] NOT NULL DEFAULT '{}',
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (start_at < end_at)
);
CREATE INDEX calendar_events_owner_time ON public.calendar_events (owner_id, start_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.calendar_events TO authenticated;
GRANT ALL ON public.calendar_events TO service_role;
ALTER TABLE public.calendar_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own events" ON public.calendar_events FOR ALL TO authenticated USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id AND EXISTS (SELECT 1 FROM public.calendars c WHERE c.id = calendar_id AND c.owner_id = auth.uid()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.calendar_events;

CREATE OR REPLACE FUNCTION public.create_booking(
  _page_id uuid, _event_type_id uuid, _start timestamptz, _end timestamptz, _buffer_min integer,
  _guest_name text, _guest_email text, _guest_phone text, _notes text, _answers jsonb,
  _time_zone text, _token_hash text, _title text, _location text, _reschedule_of uuid
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _page public.booking_pages;
  _cal uuid;
  _bid uuid;
  _pad interval := make_interval(mins => COALESCE(_buffer_min, 0));
BEGIN
  SELECT * INTO _page FROM public.booking_pages WHERE id = _page_id AND active FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Booking page not found'; END IF;
  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.owner_id = _page.owner_id AND b.status = 'confirmed'
      AND (_reschedule_of IS NULL OR b.id <> _reschedule_of)
      AND b.start_at < _end + _pad AND b.end_at > _start - _pad
  ) OR EXISTS (
    SELECT 1 FROM public.calendar_events e
    WHERE e.owner_id = _page.owner_id AND e.rrule IS NULL AND NOT e.all_day
      AND e.booking_id IS NULL
      AND e.start_at < _end + _pad AND e.end_at > _start - _pad
  ) THEN
    RAISE EXCEPTION 'SLOT_TAKEN';
  END IF;

  _cal := _page.calendar_id;
  IF _cal IS NULL THEN
    SELECT id INTO _cal FROM public.calendars WHERE owner_id = _page.owner_id AND name = 'Bookings' LIMIT 1;
    IF _cal IS NULL THEN
      INSERT INTO public.calendars (owner_id, name, color) VALUES (_page.owner_id, 'Bookings', _page.color) RETURNING id INTO _cal;
    END IF;
  END IF;

  IF _reschedule_of IS NOT NULL THEN
    UPDATE public.bookings SET start_at = _start, end_at = _end, reminder_sent_at = NULL
      WHERE id = _reschedule_of AND page_id = _page_id AND status = 'confirmed' RETURNING id INTO _bid;
    IF _bid IS NULL THEN RAISE EXCEPTION 'Booking not found'; END IF;
    UPDATE public.calendar_events SET start_at = _start, end_at = _end, updated_at = now() WHERE booking_id = _bid;
    RETURN _bid;
  END IF;

  INSERT INTO public.bookings (owner_id, page_id, event_type_id, guest_name, guest_email, guest_phone, notes, answers, start_at, end_at, time_zone, manage_token_hash)
  VALUES (_page.owner_id, _page_id, _event_type_id, _guest_name, _guest_email, _guest_phone, _notes, COALESCE(_answers, '{}'::jsonb), _start, _end, _time_zone, _token_hash)
  RETURNING id INTO _bid;

  INSERT INTO public.calendar_events (owner_id, calendar_id, title, description, location, start_at, end_at, guests, booking_id)
  VALUES (_page.owner_id, _cal, _title, COALESCE(_notes, ''), COALESCE(_location, ''), _start, _end, ARRAY[_guest_email], _bid);
  RETURN _bid;
END $$;
REVOKE ALL ON FUNCTION public.create_booking(uuid, uuid, timestamptz, timestamptz, integer, text, text, text, text, jsonb, text, text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking(uuid, uuid, timestamptz, timestamptz, integer, text, text, text, text, jsonb, text, text, text, text, uuid) TO service_role;

CREATE TABLE public.internal_job_tokens (
  name text PRIMARY KEY,
  token text NOT NULL DEFAULT encode(extensions.gen_random_bytes(32), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.internal_job_tokens TO service_role;
ALTER TABLE public.internal_job_tokens ENABLE ROW LEVEL SECURITY;
INSERT INTO public.internal_job_tokens (name) VALUES ('booking_reminders');

CREATE EXTENSION IF NOT EXISTS pg_net;
SELECT cron.schedule('booking-reminders', '7 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://project--79b2959a-e71a-43c1-8870-569d52c6f386.lovable.app/api/public/booking-reminders',
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Job-Token', (SELECT token FROM public.internal_job_tokens WHERE name = 'booking_reminders')),
    body := '{}'::jsonb
  );
$cron$);