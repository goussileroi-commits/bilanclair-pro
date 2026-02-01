-- Table to track all subscription periods (each code = new entry, not replacing)
CREATE TABLE IF NOT EXISTS public.subscription_periods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  access_code_id UUID REFERENCES public.access_codes(id),
  plan public.subscription_plan NOT NULL,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  ends_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.subscription_periods ENABLE ROW LEVEL SECURITY;

-- Users can view their own subscription periods
CREATE POLICY "Users can view own subscription periods"
ON public.subscription_periods FOR SELECT
USING (auth.uid() = user_id);

-- Create index for efficient lookups
CREATE INDEX idx_subscription_periods_user_date 
ON public.subscription_periods(user_id, starts_at, ends_at);

-- Function to get active subscription based on current date
CREATE OR REPLACE FUNCTION public.get_active_subscription(_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _active_period RECORD;
  _all_periods JSON;
BEGIN
  -- Get the currently active period (current date falls between starts_at and ends_at)
  SELECT * INTO _active_period
  FROM public.subscription_periods
  WHERE user_id = _user_id
    AND starts_at <= now()
    AND ends_at > now()
  ORDER BY 
    CASE plan 
      WHEN 'premium' THEN 3 
      WHEN 'pro' THEN 2 
      ELSE 1 
    END DESC,
    ends_at DESC
  LIMIT 1;
  
  -- Get all periods for history
  SELECT json_agg(row_to_json(p) ORDER BY p.starts_at DESC) INTO _all_periods
  FROM (
    SELECT id, plan, starts_at, ends_at, created_at
    FROM public.subscription_periods
    WHERE user_id = _user_id
    ORDER BY starts_at DESC
  ) p;
  
  -- Return result
  IF FOUND AND _active_period IS NOT NULL THEN
    RETURN json_build_object(
      'has_subscription', true,
      'plan', _active_period.plan,
      'starts_at', _active_period.starts_at,
      'expires_at', _active_period.ends_at,
      'days_remaining', EXTRACT(DAY FROM (_active_period.ends_at - now()))::int,
      'expiring_soon', (_active_period.ends_at - now()) < interval '7 days',
      'history', COALESCE(_all_periods, '[]'::json)
    );
  ELSE
    -- Check if there's a legacy subscription in user_subscriptions
    DECLARE _legacy RECORD;
    BEGIN
      SELECT * INTO _legacy
      FROM public.user_subscriptions
      WHERE user_id = _user_id
        AND is_active = true
        AND (expires_at IS NULL OR expires_at > now());
      
      IF FOUND THEN
        RETURN json_build_object(
          'has_subscription', true,
          'plan', _legacy.plan,
          'starts_at', _legacy.starts_at,
          'expires_at', _legacy.expires_at,
          'days_remaining', EXTRACT(DAY FROM (_legacy.expires_at - now()))::int,
          'expiring_soon', _legacy.expires_at IS NOT NULL AND (_legacy.expires_at - now()) < interval '7 days',
          'history', COALESCE(_all_periods, '[]'::json)
        );
      END IF;
    END;
    
    RETURN json_build_object(
      'has_subscription', false,
      'plan', 'free',
      'history', COALESCE(_all_periods, '[]'::json)
    );
  END IF;
END;
$function$;

-- Update validate_access_code to create separate periods instead of overwriting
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
  
  -- Find the last period of the SAME plan type that hasn't ended yet
  SELECT * INTO _last_period
  FROM public.subscription_periods
  WHERE user_id = _user_id
    AND plan = _access_code.plan
    AND ends_at > now()
  ORDER BY ends_at DESC
  LIMIT 1;
  
  -- Calculate new period dates
  IF FOUND THEN
    -- Same plan exists and is still active: extend from end date
    _new_starts_at := _last_period.ends_at;
    _new_ends_at := _last_period.ends_at + (_access_code.duration_months || ' months')::INTERVAL;
  ELSE
    -- No active period of this plan: start from now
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
  
  -- Create new subscription period (separate entry, no overwriting)
  INSERT INTO public.subscription_periods (user_id, access_code_id, plan, starts_at, ends_at)
  VALUES (_user_id, _access_code.id, _access_code.plan, _new_starts_at, _new_ends_at);
  
  -- Also update legacy user_subscriptions table for compatibility
  INSERT INTO public.user_subscriptions (user_id, access_code_id, plan, starts_at, expires_at, is_active)
  VALUES (_user_id, _access_code.id, _access_code.plan, now(), _new_ends_at, true)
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
    'extended', FOUND
  );
END;
$function$;

-- Update get_user_subscription to use new logic
CREATE OR REPLACE FUNCTION public.get_user_subscription(_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  RETURN public.get_active_subscription(_user_id);
END;
$function$;