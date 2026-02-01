-- Fix validate_access_code to ADD duration to remaining time instead of replacing
CREATE OR REPLACE FUNCTION public.validate_access_code(_code text, _user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _access_code RECORD;
  _existing_subscription RECORD;
  _new_expires_at TIMESTAMP WITH TIME ZONE;
  _new_plan public.subscription_plan;
  _result JSON;
BEGIN
  -- Find the code
  SELECT * INTO _access_code
  FROM public.access_codes
  WHERE code = _code;
  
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
  
  -- Check for existing active subscription
  SELECT * INTO _existing_subscription
  FROM public.user_subscriptions
  WHERE user_id = _user_id
    AND is_active = true
    AND (expires_at IS NULL OR expires_at > now());
  
  -- Calculate new expiration date
  -- CRITICAL: If user has remaining time, ADD to it instead of replacing
  IF FOUND AND _existing_subscription.expires_at > now() THEN
    -- Add new duration to existing remaining time
    _new_expires_at := _existing_subscription.expires_at + (_access_code.duration_months || ' months')::INTERVAL;
    
    -- For plan: take the higher plan between existing and new
    IF _access_code.plan = 'premium' OR _existing_subscription.plan = 'premium' THEN
      _new_plan := 'premium';
    ELSIF _access_code.plan = 'pro' OR _existing_subscription.plan = 'pro' THEN
      _new_plan := 'pro';
    ELSE
      _new_plan := _access_code.plan;
    END IF;
  ELSE
    -- No existing subscription or expired, start fresh
    _new_expires_at := now() + (_access_code.duration_months || ' months')::INTERVAL;
    _new_plan := _access_code.plan;
  END IF;
  
  -- Update the access code
  UPDATE public.access_codes
  SET status = 'used',
      used_at = now(),
      expires_at = _new_expires_at,
      used_by_user_id = _user_id
  WHERE id = _access_code.id;
  
  -- Create or update user subscription - CUMULATE the duration
  INSERT INTO public.user_subscriptions (user_id, access_code_id, plan, starts_at, expires_at, is_active)
  VALUES (_user_id, _access_code.id, _new_plan, now(), _new_expires_at, true)
  ON CONFLICT (user_id)
  DO UPDATE SET
    access_code_id = _access_code.id,
    plan = _new_plan,
    expires_at = _new_expires_at,
    is_active = true;
  
  RETURN json_build_object(
    'success', true,
    'plan', _new_plan,
    'expires_at', _new_expires_at,
    'duration_months', _access_code.duration_months,
    'cumulated', FOUND AND _existing_subscription.expires_at > now()
  );
END;
$function$;