-- 1. Create storage bucket for payment receipts
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-receipts', 'payment-receipts', false, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
ON CONFLICT (id) DO NOTHING;

-- Storage policies for payment receipts
CREATE POLICY "Users can upload their own receipts"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'payment-receipts' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users can view their own receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'payment-receipts' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Super admin can view all receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'payment-receipts' AND public.is_super_admin(auth.uid()));

CREATE POLICY "Super admin can delete receipts"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'payment-receipts' AND public.is_super_admin(auth.uid()));

-- 2. Create payment_requests table for tracking payment submissions
CREATE TABLE IF NOT EXISTS public.payment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email TEXT NOT NULL,
  user_name TEXT,
  business_name TEXT,
  plan subscription_plan NOT NULL,
  duration_months INTEGER NOT NULL DEFAULT 1,
  amount_fcfa INTEGER NOT NULL,
  payment_method TEXT NOT NULL, -- 'waa', 'mtn', 'moov'
  receipt_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  rejection_reason TEXT,
  reviewed_at TIMESTAMP WITH TIME ZONE,
  reviewed_by UUID REFERENCES auth.users(id),
  access_code_id UUID REFERENCES access_codes(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on payment_requests
ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

-- Users can insert their own payment requests
CREATE POLICY "Users can create payment requests"
ON public.payment_requests FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Users can view their own payment requests
CREATE POLICY "Users can view own payment requests"
ON public.payment_requests FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Super admin can view all payment requests
CREATE POLICY "Super admin can view all payment requests"
ON public.payment_requests FOR SELECT
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- Super admin can update payment requests (approve/reject)
CREATE POLICY "Super admin can update payment requests"
ON public.payment_requests FOR UPDATE
TO authenticated
USING (public.is_super_admin(auth.uid()));

-- 3. Update generate_access_code to use correct prices (Pro: 2500, Premium: 5000)
CREATE OR REPLACE FUNCTION public.generate_access_code(_plan subscription_plan, _duration_months integer, _created_by uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _code TEXT;
  _price INTEGER;
  _new_code RECORD;
BEGIN
  -- Generate unique code (8 characters alphanumeric)
  _code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  
  -- Ensure uniqueness
  WHILE EXISTS (SELECT 1 FROM public.access_codes WHERE code = _code) LOOP
    _code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  END LOOP;
  
  -- Set price based on plan and duration (Pro: 2500 FCFA/month, Premium: 5000 FCFA/month)
  IF _plan = 'pro' THEN
    _price := 2500 * _duration_months;
  ELSIF _plan = 'premium' THEN
    _price := 5000 * _duration_months;
  ELSE
    _price := 0;
  END IF;
  
  -- Insert the new code
  INSERT INTO public.access_codes (code, plan, duration_months, price_fcfa, created_by_user_id)
  VALUES (_code, _plan, _duration_months, _price, _created_by)
  RETURNING * INTO _new_code;
  
  RETURN json_build_object(
    'success', true,
    'code', _new_code.code,
    'plan', _new_code.plan,
    'duration_months', _new_code.duration_months,
    'price_fcfa', _new_code.price_fcfa
  );
END;
$function$;

-- 4. Fix validate_access_code to properly cumulate durations
CREATE OR REPLACE FUNCTION public.validate_access_code(_code text, _user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _access_code RECORD;
  _last_period RECORD;
  _new_starts_at TIMESTAMP WITH TIME ZONE;
  _new_ends_at TIMESTAMP WITH TIME ZONE;
BEGIN
  -- Find the code
  SELECT * INTO _access_code
  FROM public.access_codes
  WHERE code = UPPER(_code);
  
  -- Check if code exists
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Code invalide');
  END IF;
  
  -- Check if code is already used
  IF _access_code.status = 'used' THEN
    RETURN json_build_object('success', false, 'error', 'Ce code a déjà été utilisé');
  END IF;
  
  -- Check if code is expired
  IF _access_code.status = 'expired' THEN
    RETURN json_build_object('success', false, 'error', 'Ce code a expiré');
  END IF;
  
  -- CRITICAL: Find the LATEST subscription period that hasn't ended yet (ANY plan)
  -- This ensures new subscriptions START AFTER the current one ends
  SELECT * INTO _last_period
  FROM public.subscription_periods
  WHERE user_id = _user_id
    AND ends_at > now()
  ORDER BY ends_at DESC
  LIMIT 1;
  
  -- Calculate new period dates
  IF FOUND AND _last_period.ends_at > now() THEN
    -- User has active subscription: NEW period starts AFTER current one ends
    _new_starts_at := _last_period.ends_at;
    _new_ends_at := _last_period.ends_at + (_access_code.duration_months || ' months')::INTERVAL;
  ELSE
    -- No active subscription: start from now
    _new_starts_at := now();
    _new_ends_at := now() + (_access_code.duration_months || ' months')::INTERVAL;
  END IF;
  
  -- Update the access code
  UPDATE public.access_codes
  SET status = 'used',
      used_at = now(),
      expires_at = _new_ends_at,
      used_by_user_id = _user_id
  WHERE id = _access_code.id;
  
  -- Create new subscription period
  INSERT INTO public.subscription_periods (user_id, access_code_id, plan, starts_at, ends_at)
  VALUES (_user_id, _access_code.id, _access_code.plan, _new_starts_at, _new_ends_at);
  
  -- Update legacy user_subscriptions for compatibility
  INSERT INTO public.user_subscriptions (user_id, access_code_id, plan, starts_at, expires_at, is_active)
  VALUES (_user_id, _access_code.id, _access_code.plan, _new_starts_at, _new_ends_at, true)
  ON CONFLICT (user_id)
  DO UPDATE SET
    access_code_id = _access_code.id,
    plan = CASE 
      WHEN _access_code.plan = 'premium' THEN 'premium'::subscription_plan
      WHEN user_subscriptions.plan = 'premium' AND user_subscriptions.expires_at > now() THEN 'premium'::subscription_plan
      ELSE _access_code.plan
    END,
    expires_at = GREATEST(user_subscriptions.expires_at, _new_ends_at),
    is_active = true;
  
  RETURN json_build_object(
    'success', true,
    'plan', _access_code.plan,
    'starts_at', _new_starts_at,
    'expires_at', _new_ends_at,
    'duration_months', _access_code.duration_months,
    'extended', _last_period IS NOT NULL
  );
END;
$function$;

-- 5. Function to approve payment request and generate code
CREATE OR REPLACE FUNCTION public.approve_payment_request(_request_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _request RECORD;
  _code_result JSON;
BEGIN
  -- Verify caller is super admin
  IF NOT public.is_super_admin(auth.uid()) THEN
    RETURN json_build_object('success', false, 'error', 'Non autorisé');
  END IF;
  
  -- Get the payment request
  SELECT * INTO _request
  FROM public.payment_requests
  WHERE id = _request_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Demande non trouvée ou déjà traitée');
  END IF;
  
  -- Generate access code
  SELECT public.generate_access_code(_request.plan, _request.duration_months, auth.uid()) INTO _code_result;
  
  IF NOT (_code_result->>'success')::boolean THEN
    RETURN json_build_object('success', false, 'error', 'Erreur lors de la génération du code');
  END IF;
  
  -- Update payment request
  UPDATE public.payment_requests
  SET status = 'approved',
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      access_code_id = (SELECT id FROM public.access_codes WHERE code = _code_result->>'code')
  WHERE id = _request_id;
  
  -- Create notification for user
  INSERT INTO public.notification_history (user_id, type, title, body, data)
  VALUES (
    _request.user_id,
    'payment_approved',
    'Paiement validé !',
    'Votre paiement a été validé. Votre code d''activation est: ' || (_code_result->>'code'),
    json_build_object(
      'code', _code_result->>'code',
      'plan', _request.plan,
      'duration_months', _request.duration_months
    )::jsonb
  );
  
  RETURN json_build_object(
    'success', true,
    'code', _code_result->>'code',
    'user_email', _request.user_email
  );
END;
$function$;

-- 6. Function to reject payment request
CREATE OR REPLACE FUNCTION public.reject_payment_request(_request_id uuid, _reason text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _request RECORD;
BEGIN
  -- Verify caller is super admin
  IF NOT public.is_super_admin(auth.uid()) THEN
    RETURN json_build_object('success', false, 'error', 'Non autorisé');
  END IF;
  
  -- Get the payment request
  SELECT * INTO _request
  FROM public.payment_requests
  WHERE id = _request_id AND status = 'pending';
  
  IF NOT FOUND THEN
    RETURN json_build_object('success', false, 'error', 'Demande non trouvée ou déjà traitée');
  END IF;
  
  -- Update payment request
  UPDATE public.payment_requests
  SET status = 'rejected',
      reviewed_at = now(),
      reviewed_by = auth.uid(),
      rejection_reason = _reason
  WHERE id = _request_id;
  
  -- Create notification for user
  INSERT INTO public.notification_history (user_id, type, title, body, data)
  VALUES (
    _request.user_id,
    'payment_rejected',
    'Paiement refusé',
    'Votre demande de paiement a été refusée. Raison: ' || COALESCE(_reason, 'Non spécifiée'),
    json_build_object('reason', _reason)::jsonb
  );
  
  RETURN json_build_object('success', true);
END;
$function$;

-- 7. Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notification_history;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_requests;