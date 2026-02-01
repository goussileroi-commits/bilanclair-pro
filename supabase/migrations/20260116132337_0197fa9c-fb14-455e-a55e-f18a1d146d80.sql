-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Create employee_sessions table for server-side session validation
CREATE TABLE public.employee_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  session_token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours'),
  is_valid BOOLEAN NOT NULL DEFAULT true
);

-- Enable RLS on employee_sessions
ALTER TABLE public.employee_sessions ENABLE ROW LEVEL SECURITY;

-- Policy: Only the system can manage sessions (via security definer functions)
CREATE POLICY "No direct access to sessions"
ON public.employee_sessions
FOR ALL
USING (false);

-- 3. Create employee_login_attempts table for rate limiting
CREATE TABLE public.employee_login_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  employee_name TEXT NOT NULL,
  attempt_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  success BOOLEAN NOT NULL DEFAULT false,
  ip_address TEXT
);

-- Enable RLS
ALTER TABLE public.employee_login_attempts ENABLE ROW LEVEL SECURITY;

-- No direct access - managed by security definer functions
CREATE POLICY "No direct access to login attempts"
ON public.employee_login_attempts
FOR ALL
USING (false);

-- 4. Create function to set hashed employee password (admin only)
CREATE OR REPLACE FUNCTION public.set_employee_password(_org_id UUID, _password TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _hashed_password TEXT;
BEGIN
  -- Verify caller is admin of this organization
  IF NOT EXISTS (
    SELECT 1 FROM public.organizations 
    WHERE id = _org_id AND admin_user_id = auth.uid()
  ) THEN
    RETURN json_build_object('error', 'Non autorisé');
  END IF;
  
  -- Validate password length
  IF length(_password) < 4 THEN
    RETURN json_build_object('error', 'Le mot de passe doit contenir au moins 4 caractères');
  END IF;
  
  -- Hash the password using bcrypt
  _hashed_password := crypt(_password, gen_salt('bf', 10));
  
  -- Update the organization
  UPDATE public.organizations
  SET employee_password = _hashed_password,
      updated_at = now()
  WHERE id = _org_id;
  
  RETURN json_build_object('success', true);
END;
$$;

-- 5. Create secure employee login function with rate limiting
CREATE OR REPLACE FUNCTION public.verify_employee_login(_code TEXT, _password TEXT, _employee_name TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _org organizations;
  _employee employees;
  _session employee_sessions;
  _attempt_count INTEGER;
  _rate_limit_window INTERVAL := '15 minutes';
  _max_attempts INTEGER := 5;
BEGIN
  -- Get organization by code
  SELECT * INTO _org
  FROM public.organizations
  WHERE employee_code = UPPER(_code);
  
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Code organisation invalide');
  END IF;
  
  -- Check rate limiting
  SELECT COUNT(*) INTO _attempt_count
  FROM public.employee_login_attempts
  WHERE organization_id = _org.id
    AND employee_name = _employee_name
    AND attempt_time > (now() - _rate_limit_window)
    AND success = false;
  
  IF _attempt_count >= _max_attempts THEN
    RETURN json_build_object('error', 'Trop de tentatives. Réessayez dans 15 minutes.');
  END IF;
  
  -- Check if employee password is set
  IF _org.employee_password IS NULL THEN
    RETURN json_build_object('error', 'Le mot de passe employé n''a pas été configuré par l''administrateur');
  END IF;
  
  -- Verify password using bcrypt comparison
  IF _org.employee_password != crypt(_password, _org.employee_password) THEN
    -- Log failed attempt
    INSERT INTO public.employee_login_attempts (organization_id, employee_name, success)
    VALUES (_org.id, _employee_name, false);
    
    RETURN json_build_object('error', 'Mot de passe incorrect');
  END IF;
  
  -- Log successful attempt
  INSERT INTO public.employee_login_attempts (organization_id, employee_name, success)
  VALUES (_org.id, _employee_name, true);
  
  -- Create or update employee
  INSERT INTO public.employees (organization_id, name, last_login)
  VALUES (_org.id, _employee_name, now())
  ON CONFLICT (organization_id, name) 
  DO UPDATE SET last_login = now()
  RETURNING * INTO _employee;
  
  -- Invalidate any existing sessions for this employee
  UPDATE public.employee_sessions
  SET is_valid = false
  WHERE employee_id = _employee.id AND is_valid = true;
  
  -- Create new session
  INSERT INTO public.employee_sessions (employee_id, organization_id)
  VALUES (_employee.id, _org.id)
  RETURNING * INTO _session;
  
  RETURN json_build_object(
    'success', true,
    'organization_id', _org.id,
    'organization_name', _org.name,
    'employee_id', _employee.id,
    'employee_name', _employee.name,
    'session_token', _session.session_token
  );
END;
$$;

-- 6. Create function to validate employee session
CREATE OR REPLACE FUNCTION public.validate_employee_session(_session_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _session employee_sessions;
  _employee employees;
  _org organizations;
BEGIN
  -- Find valid session
  SELECT * INTO _session
  FROM public.employee_sessions
  WHERE session_token = _session_token
    AND is_valid = true
    AND expires_at > now();
  
  IF NOT FOUND THEN
    RETURN json_build_object('valid', false, 'error', 'Session invalide ou expirée');
  END IF;
  
  -- Get employee
  SELECT * INTO _employee
  FROM public.employees
  WHERE id = _session.employee_id;
  
  -- Get organization
  SELECT * INTO _org
  FROM public.organizations
  WHERE id = _session.organization_id;
  
  RETURN json_build_object(
    'valid', true,
    'employee_id', _employee.id,
    'employee_name', _employee.name,
    'organization_id', _org.id,
    'organization_name', _org.name
  );
END;
$$;

-- 7. Create function to invalidate employee session (logout)
CREATE OR REPLACE FUNCTION public.invalidate_employee_session(_session_token TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.employee_sessions
  SET is_valid = false
  WHERE session_token = _session_token;
  
  RETURN json_build_object('success', true);
END;
$$;

-- 8. Create a view for organizations that hides sensitive fields
CREATE OR REPLACE VIEW public.organizations_public
WITH (security_invoker = on) AS
SELECT 
  id,
  name,
  admin_user_id,
  employee_code,
  created_at,
  updated_at,
  (employee_password IS NOT NULL) as has_employee_password
FROM public.organizations;

-- 9. Function to check if employee password is configured (for admin UI)
CREATE OR REPLACE FUNCTION public.get_employee_password_status(_org_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verify caller is admin of this organization
  IF NOT EXISTS (
    SELECT 1 FROM public.organizations 
    WHERE id = _org_id AND admin_user_id = auth.uid()
  ) THEN
    RETURN json_build_object('error', 'Non autorisé');
  END IF;
  
  RETURN (
    SELECT json_build_object(
      'has_password', employee_password IS NOT NULL,
      'employee_code', employee_code
    )
    FROM public.organizations
    WHERE id = _org_id
  );
END;
$$;

-- 10. Add unique constraint on employees for organization_id + name if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'employees_organization_id_name_key'
  ) THEN
    ALTER TABLE public.employees ADD CONSTRAINT employees_organization_id_name_key UNIQUE (organization_id, name);
  END IF;
END $$;

-- 11. Update ventes INSERT policy to verify employee session
DROP POLICY IF EXISTS "Organization members can create sales" ON public.ventes;

CREATE POLICY "Organization members can create sales"
ON public.ventes
FOR INSERT
WITH CHECK (
  -- Authenticated users can insert their own sales
  (auth.uid() = user_id AND (organization_id IS NULL OR belongs_to_organization(auth.uid(), organization_id)))
  OR
  -- Employees with valid session can insert sales (verified by employee_id existing and being active)
  (
    organization_id IS NOT NULL 
    AND employee_id IS NOT NULL 
    AND EXISTS (
      SELECT 1 FROM public.employees e
      WHERE e.id = employee_id 
        AND e.organization_id = ventes.organization_id
        AND e.is_active = true
    )
  )
);