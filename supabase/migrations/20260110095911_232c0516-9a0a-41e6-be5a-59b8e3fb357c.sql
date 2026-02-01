-- Drop the overly permissive policy that exposes all invitation tokens
DROP POLICY IF EXISTS "Anyone can view invitation by token" ON public.invitations;

-- Create table to track password verification attempts for rate limiting
CREATE TABLE IF NOT EXISTS public.password_verification_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  attempt_time timestamp with time zone NOT NULL DEFAULT now(),
  success boolean NOT NULL DEFAULT false
);

-- Create index for efficient rate limit queries
CREATE INDEX IF NOT EXISTS idx_attempts_user_time ON public.password_verification_attempts(user_id, attempt_time);
CREATE INDEX IF NOT EXISTS idx_attempts_org_time ON public.password_verification_attempts(organization_id, attempt_time);

-- Enable RLS on the attempts table (only edge functions with service role can access)
ALTER TABLE public.password_verification_attempts ENABLE ROW LEVEL SECURITY;

-- No RLS policies needed - only service role key in edge functions will access this table

-- Create a secure RPC function to accept invitations by token
-- This uses SECURITY DEFINER to bypass RLS and validate the token internally
CREATE OR REPLACE FUNCTION public.accept_invitation_by_token(_token text, _user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _invitation invitations;
  _existing_role user_roles;
BEGIN
  -- Check if user already has a role
  SELECT * INTO _existing_role
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1;
  
  IF FOUND THEN
    RETURN json_build_object('error', 'Vous êtes déjà membre d''une organisation');
  END IF;

  -- Get invitation by token (bypasses RLS with SECURITY DEFINER)
  SELECT * INTO _invitation
  FROM public.invitations
  WHERE token = _token
    AND status = 'pending';
    
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Invitation invalide ou déjà utilisée');
  END IF;
  
  -- Check expiration
  IF _invitation.expires_at < now() THEN
    RETURN json_build_object('error', 'Invitation expirée');
  END IF;
  
  -- Insert user role
  INSERT INTO public.user_roles (user_id, organization_id, role)
  VALUES (_user_id, _invitation.organization_id, 'employee');
  
  -- Mark invitation as accepted
  UPDATE public.invitations
  SET status = 'accepted'
  WHERE id = _invitation.id;
  
  RETURN json_build_object(
    'success', true,
    'organization_id', _invitation.organization_id
  );
END;
$$;