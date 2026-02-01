-- Remove the admin policy that exposes user emails to organization admins
DROP POLICY IF EXISTS "Admins can view organization member profiles" ON public.profiles;