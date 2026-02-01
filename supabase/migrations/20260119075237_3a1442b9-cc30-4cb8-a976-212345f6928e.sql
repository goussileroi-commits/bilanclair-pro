-- Create a secure function to delete an employee with all related data
-- This function bypasses RLS using SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.delete_employee(
  _employee_id uuid,
  _organization_id uuid,
  _delete_sales boolean DEFAULT false
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _employee RECORD;
BEGIN
  -- Verify the employee exists and belongs to the organization
  SELECT * INTO _employee
  FROM public.employees
  WHERE id = _employee_id 
    AND organization_id = _organization_id;
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Employé non trouvé');
  END IF;
  
  -- Delete or update sales based on option
  IF _delete_sales THEN
    DELETE FROM public.ventes
    WHERE employee_id = _employee_id;
  ELSE
    UPDATE public.ventes
    SET employee_id = NULL
    WHERE employee_id = _employee_id;
  END IF;
  
  -- Delete employee sessions (bypasses RLS which blocks direct access)
  DELETE FROM public.employee_sessions
  WHERE employee_id = _employee_id;
  
  -- Delete the employee
  DELETE FROM public.employees
  WHERE id = _employee_id;
  
  RETURN json_build_object(
    'success', true, 
    'deleted', _employee.name,
    'sales_deleted', _delete_sales
  );
END;
$function$;