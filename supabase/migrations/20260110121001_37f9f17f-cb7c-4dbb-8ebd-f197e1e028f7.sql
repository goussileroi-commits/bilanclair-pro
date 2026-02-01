-- Add employee_password and employee_code to organizations
ALTER TABLE public.organizations 
ADD COLUMN employee_password TEXT,
ADD COLUMN employee_code TEXT UNIQUE;

-- Generate unique employee codes for existing organizations
UPDATE public.organizations 
SET employee_code = UPPER(SUBSTRING(MD5(id::text) FROM 1 FOR 6))
WHERE employee_code IS NULL;

-- Make employee_code NOT NULL after initial population
ALTER TABLE public.organizations ALTER COLUMN employee_code SET NOT NULL;

-- Create employees table to track employee names
CREATE TABLE public.employees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  last_login TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  UNIQUE(organization_id, name)
);

-- Enable RLS on employees
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

-- RLS policies for employees table
CREATE POLICY "Organization members can view employees"
ON public.employees
FOR SELECT
USING (belongs_to_organization(auth.uid(), organization_id));

CREATE POLICY "Admins can manage employees"
ON public.employees
FOR ALL
USING (EXISTS (
  SELECT 1 FROM organizations 
  WHERE organizations.id = employees.organization_id 
  AND organizations.admin_user_id = auth.uid()
));

-- Add employee_id and employee_name to ventes table
ALTER TABLE public.ventes 
ADD COLUMN employee_id UUID REFERENCES public.employees(id),
ADD COLUMN employee_name TEXT;

-- Create function to get organization by employee code (public access)
CREATE OR REPLACE FUNCTION public.get_organization_by_code(_code TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _org organizations;
BEGIN
  SELECT * INTO _org
  FROM public.organizations
  WHERE employee_code = UPPER(_code);
  
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Code organisation invalide');
  END IF;
  
  RETURN json_build_object(
    'id', _org.id,
    'name', _org.name,
    'has_password', _org.employee_password IS NOT NULL
  );
END;
$$;

-- Create function to verify employee login
CREATE OR REPLACE FUNCTION public.verify_employee_login(_code TEXT, _password TEXT, _employee_name TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _org organizations;
  _employee employees;
BEGIN
  -- Get organization by code
  SELECT * INTO _org
  FROM public.organizations
  WHERE employee_code = UPPER(_code);
  
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Code organisation invalide');
  END IF;
  
  -- Check if employee password is set
  IF _org.employee_password IS NULL THEN
    RETURN json_build_object('error', 'Le mot de passe employé n''a pas été configuré par l''administrateur');
  END IF;
  
  -- Verify password
  IF _org.employee_password != _password THEN
    RETURN json_build_object('error', 'Mot de passe incorrect');
  END IF;
  
  -- Create or update employee
  INSERT INTO public.employees (organization_id, name, last_login)
  VALUES (_org.id, _employee_name, now())
  ON CONFLICT (organization_id, name) 
  DO UPDATE SET last_login = now()
  RETURNING * INTO _employee;
  
  RETURN json_build_object(
    'success', true,
    'organization_id', _org.id,
    'organization_name', _org.name,
    'employee_id', _employee.id,
    'employee_name', _employee.name
  );
END;
$$;

-- Grant execute on public functions
GRANT EXECUTE ON FUNCTION public.get_organization_by_code TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_employee_login TO anon, authenticated;

-- Update RLS policy for ventes to allow employee inserts
DROP POLICY IF EXISTS "Organization members can create sales" ON public.ventes;
CREATE POLICY "Organization members can create sales"
ON public.ventes
FOR INSERT
WITH CHECK (
  (auth.uid() = user_id AND (organization_id IS NULL OR belongs_to_organization(auth.uid(), organization_id)))
  OR
  (organization_id IS NOT NULL AND employee_id IS NOT NULL)
);