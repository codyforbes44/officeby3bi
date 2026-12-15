ALTER TABLE public.mail_domain_registry ADD COLUMN IF NOT EXISTS verified_at timestamptz;
COMMENT ON COLUMN public.mail_domain_registry.verified_at IS 'When the provider first confirmed the DNS records. NULL = never proven; such a claim may be released to another account after the hold period.';
UPDATE public.mail_domain_registry SET verified_at = created_at WHERE verified_at IS NULL;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR coalesce(auth.role(), 'service_role') = 'service_role')
     AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
     -- A suspended account keeps its role row and, for a while, a valid session; neither grants the role.
     AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = _user_id AND u.banned_until IS NOT NULL AND u.banned_until > now())
$function$;