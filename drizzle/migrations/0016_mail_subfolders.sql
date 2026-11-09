CREATE TABLE public.mail_folders (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 80),
 parent_id uuid REFERENCES public.mail_folders(id) ON DELETE CASCADE,
 parent_system text CHECK (parent_system IS NULL OR parent_system = 'inbox'),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK (parent_id IS NULL OR parent_system IS NULL)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mail_folders TO authenticated;
GRANT ALL ON public.mail_folders TO service_role;
ALTER TABLE public.mail_folders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own mail folders" ON public.mail_folders FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());
CREATE UNIQUE INDEX mail_folder_sibling_name ON public.mail_folders(owner_id, coalesce(parent_id::text, parent_system, 'root'), lower(trim(name)));
CREATE INDEX mail_folder_parent_idx ON public.mail_folders(owner_id, parent_id);
CREATE FUNCTION public.validate_mail_folder() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(NEW.owner_id::text, 0));
 NEW.name := trim(NEW.name);
 IF TG_OP = 'UPDATE' AND NEW.owner_id <> OLD.owner_id THEN RAISE EXCEPTION 'Folder owner cannot change'; END IF;
 IF NEW.parent_id IS NOT NULL THEN
  IF NOT EXISTS (SELECT 1 FROM public.mail_folders WHERE id = NEW.parent_id AND owner_id = NEW.owner_id) THEN RAISE EXCEPTION 'Parent folder not found'; END IF;
  IF EXISTS (WITH RECURSIVE ancestors AS (SELECT id, parent_id FROM public.mail_folders WHERE id = NEW.parent_id UNION ALL SELECT f.id, f.parent_id FROM public.mail_folders f JOIN ancestors a ON f.id = a.parent_id) SELECT 1 FROM ancestors WHERE id = NEW.id) THEN RAISE EXCEPTION 'Folder cycle is not allowed'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_mail_folder BEFORE INSERT OR UPDATE ON public.mail_folders FOR EACH ROW EXECUTE FUNCTION public.validate_mail_folder();
ALTER TABLE public.emails ADD COLUMN custom_folder_id uuid REFERENCES public.mail_folders(id) ON DELETE SET NULL;
CREATE INDEX emails_custom_folder_idx ON public.emails(owner_id, custom_folder_id, created_at DESC, id DESC);
CREATE FUNCTION public.validate_email_folder() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'UPDATE' AND NEW.folder IS DISTINCT FROM OLD.folder AND NEW.custom_folder_id IS NOT DISTINCT FROM OLD.custom_folder_id THEN NEW.custom_folder_id := NULL; END IF;
 IF NEW.custom_folder_id IS NOT NULL THEN
  IF NOT EXISTS (SELECT 1 FROM public.mail_folders WHERE id = NEW.custom_folder_id AND owner_id = NEW.owner_id) THEN RAISE EXCEPTION 'Destination folder not found'; END IF;
  NEW.folder := 'inbox';
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER validate_email_folder BEFORE INSERT OR UPDATE ON public.emails FOR EACH ROW EXECUTE FUNCTION public.validate_email_folder();
INSERT INTO public.mail_folders(owner_id, name, parent_system) SELECT p.id, n.name, 'inbox' FROM public.profiles p CROSS JOIN (VALUES ('Billing'), ('High Priority')) n(name);
CREATE FUNCTION public.seed_mail_subfolders() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 INSERT INTO public.mail_folders(owner_id, name, parent_system) VALUES (NEW.id, 'Billing', 'inbox'), (NEW.id, 'High Priority', 'inbox');
 RETURN NEW;
END $$;
CREATE TRIGGER seed_mail_subfolders AFTER INSERT ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.seed_mail_subfolders();