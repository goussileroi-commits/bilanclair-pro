-- Allow users to create notifications (for in-app notification system)
DO $$ 
BEGIN
  -- Drop existing policy if exists
  IF EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'notification_history' AND policyname = 'Users can create notifications for themselves') THEN
    DROP POLICY "Users can create notifications for themselves" ON public.notification_history;
  END IF;
END $$;

-- Create policy to allow users to create notifications
CREATE POLICY "Users can create notifications for themselves" 
ON public.notification_history 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);