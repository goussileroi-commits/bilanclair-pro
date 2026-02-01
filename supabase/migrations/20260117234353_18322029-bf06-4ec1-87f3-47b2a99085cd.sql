-- Remove the permissive INSERT policy that allows anyone to insert notifications
DROP POLICY IF EXISTS "System can insert notifications" ON public.notification_history;