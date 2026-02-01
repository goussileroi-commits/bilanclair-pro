-- Enable pgcrypto extension for bcrypt password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Grant usage on the extension functions
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

-- Recreate set_employee_password function to use extensions.crypt
CREATE OR REPLACE FUNCTION public.set_employee_password(_org_id uuid, _password text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
  _hashed_password := extensions.crypt(_password, extensions.gen_salt('bf', 10));
  
  -- Update the organization
  UPDATE public.organizations
  SET employee_password = _hashed_password,
      updated_at = now()
  WHERE id = _org_id;
  
  RETURN json_build_object('success', true);
END;
$function$;

-- Recreate verify_employee_login function to use extensions.crypt
CREATE OR REPLACE FUNCTION public.verify_employee_login(_code text, _password text, _employee_name text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
  IF _org.employee_password != extensions.crypt(_password, _org.employee_password) THEN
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
$function$;