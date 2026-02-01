-- Fix overly permissive RLS policies

-- Drop the permissive policies
DROP POLICY IF EXISTS "Anyone can validate codes" ON public.access_codes;
DROP POLICY IF EXISTS "System can manage subscriptions" ON public.user_subscriptions;

-- Create more restrictive policy for code validation (authenticated users only)
CREATE POLICY "Authenticated users can validate codes"
ON public.access_codes
FOR SELECT
TO authenticated
USING (true);

-- Create proper policies for user_subscriptions
CREATE POLICY "Users can insert their own subscription"
ON public.user_subscriptions
FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own subscription"
ON public.user_subscriptions
FOR UPDATE
TO authenticated
USING (user_id = auth.uid());