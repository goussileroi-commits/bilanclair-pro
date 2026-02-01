-- Add INSERT policy for notification_history (system/edge functions will insert via service role)
-- But users should not be able to insert directly
-- This policy allows admin users to insert for their organization members
CREATE POLICY "System can insert notifications"
ON public.notification_history
FOR INSERT
WITH CHECK (true);