CREATE TABLE public.mail_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT mail_categories_name_length CHECK (char_length(name) BETWEEN 1 AND 40),
  CONSTRAINT mail_categories_owner_name_unique UNIQUE (owner_id, name)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.mail_categories TO authenticated;
GRANT ALL ON public.mail_categories TO service_role;

ALTER TABLE public.mail_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own mail categories"
ON public.mail_categories
FOR ALL
TO authenticated
USING (auth.uid() = owner_id)
WITH CHECK (auth.uid() = owner_id);

CREATE TABLE public.email_category_assignments (
  email_id uuid NOT NULL REFERENCES public.emails(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.mail_categories(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (email_id, category_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_category_assignments TO authenticated;
GRANT ALL ON public.email_category_assignments TO service_role;

ALTER TABLE public.email_category_assignments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own email category assignments"
ON public.email_category_assignments
FOR ALL
TO authenticated
USING (
  auth.uid() = owner_id
  AND EXISTS (SELECT 1 FROM public.emails e WHERE e.id = email_id AND e.owner_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.mail_categories c WHERE c.id = category_id AND c.owner_id = auth.uid())
)
WITH CHECK (
  auth.uid() = owner_id
  AND EXISTS (SELECT 1 FROM public.emails e WHERE e.id = email_id AND e.owner_id = auth.uid())
  AND EXISTS (SELECT 1 FROM public.mail_categories c WHERE c.id = category_id AND c.owner_id = auth.uid())
);

CREATE INDEX email_category_assignments_owner_email_idx
ON public.email_category_assignments (owner_id, email_id);

CREATE OR REPLACE FUNCTION public.apply_mail_organization(_moves jsonb, _categories jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _move jsonb;
  _assignment jsonb;
  _category_id uuid;
  _moved integer := 0;
  _categorized integer := 0;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  FOR _move IN SELECT value FROM jsonb_array_elements(COALESCE(_moves, '[]'::jsonb))
  LOOP
    UPDATE public.emails
    SET folder = (_move->>'folder')::public.mail_folder
    WHERE id = (_move->>'email_id')::uuid
      AND owner_id = _uid
      AND folder NOT IN ('sent'::public.mail_folder, 'drafts'::public.mail_folder)
      AND (_move->>'folder') IN ('inbox', 'archive', 'spam', 'trash');
    _moved := _moved + CASE WHEN FOUND THEN 1 ELSE 0 END;
  END LOOP;

  FOR _assignment IN SELECT value FROM jsonb_array_elements(COALESCE(_categories, '[]'::jsonb))
  LOOP
    IF EXISTS (
      SELECT 1 FROM public.emails
      WHERE id = (_assignment->>'email_id')::uuid AND owner_id = _uid
    ) THEN
      INSERT INTO public.mail_categories (owner_id, name)
      VALUES (_uid, left(trim(_assignment->>'category'), 40))
      ON CONFLICT (owner_id, name) DO UPDATE SET name = EXCLUDED.name
      RETURNING id INTO _category_id;

      INSERT INTO public.email_category_assignments (email_id, category_id, owner_id)
      VALUES ((_assignment->>'email_id')::uuid, _category_id, _uid)
      ON CONFLICT (email_id, category_id) DO NOTHING;
      _categorized := _categorized + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('moved', _moved, 'categorized', _categorized);
END;
$$;

GRANT EXECUTE ON FUNCTION public.apply_mail_organization(jsonb, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.apply_mail_organization(jsonb, jsonb) TO service_role;