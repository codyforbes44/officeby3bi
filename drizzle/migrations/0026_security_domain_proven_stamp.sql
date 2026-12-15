CREATE OR REPLACE FUNCTION public.mail_domain_registry_proven()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.verified_at IS NULL AND NEW.status IN ('verified', 'partially_verified') THEN
    NEW.verified_at := now();
  END IF;
  -- Once proven, always proven: the stamp can't be cleared.
  IF TG_OP = 'UPDATE' AND OLD.verified_at IS NOT NULL AND NEW.verified_at IS NULL THEN
    NEW.verified_at := OLD.verified_at;
  END IF;
  RETURN NEW;
END $function$;
REVOKE ALL ON FUNCTION public.mail_domain_registry_proven() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS mail_domain_registry_proven ON public.mail_domain_registry;
CREATE TRIGGER mail_domain_registry_proven BEFORE INSERT OR UPDATE ON public.mail_domain_registry
  FOR EACH ROW EXECUTE FUNCTION public.mail_domain_registry_proven();