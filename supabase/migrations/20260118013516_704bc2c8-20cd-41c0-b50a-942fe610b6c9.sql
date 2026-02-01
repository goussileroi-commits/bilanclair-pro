-- Create enum for subscription plans
CREATE TYPE public.subscription_plan AS ENUM ('free', 'pro', 'premium');

-- Create enum for access code status
CREATE TYPE public.access_code_status AS ENUM ('unused', 'used', 'expired');

-- Create access_codes table
CREATE TABLE public.access_codes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  plan subscription_plan NOT NULL DEFAULT 'pro',
  duration_months INTEGER NOT NULL DEFAULT 1,
  price_fcfa INTEGER NOT NULL DEFAULT 5000,
  status access_code_status NOT NULL DEFAULT 'unused',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  used_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  used_by_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by_user_id UUID NOT NULL
);

-- Create user_subscriptions table to track active subscriptions
CREATE TABLE public.user_subscriptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  access_code_id UUID REFERENCES public.access_codes(id) ON DELETE SET NULL,
  plan subscription_plan NOT NULL DEFAULT 'free',
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

-- Enable RLS
ALTER TABLE public.access_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;

-- RLS policies for access_codes
-- Only app owner can see and manage codes (we'll use a specific user_id or check)
CREATE POLICY "Owner can manage access codes"
ON public.access_codes
FOR ALL
USING (created_by_user_id = auth.uid());

-- Anyone can check if a code is valid (for validation)
CREATE POLICY "Anyone can validate codes"
ON public.access_codes
FOR SELECT
USING (true);

-- RLS policies for user_subscriptions
CREATE POLICY "Users can view their own subscription"
ON public.user_subscriptions
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "System can manage subscriptions"
ON public.user_subscriptions
FOR ALL
USING (true);

-- Function to validate and use an access code
CREATE OR REPLACE FUNCTION public.validate_access_code(_code TEXT, _user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _access_code RECORD;
  _expires_at TIMESTAMP WITH TIME ZONE;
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
  
  -- Calculate expiration date
  _expires_at := now() + (_access_code.duration_months || ' months')::INTERVAL;
  
  -- Update the access code
  UPDATE public.access_codes
  SET status = 'used',
      used_at = now(),
      expires_at = _expires_at,
      used_by_user_id = _user_id
  WHERE id = _access_code.id;
  
  -- Create or update user subscription
  INSERT INTO public.user_subscriptions (user_id, access_code_id, plan, starts_at, expires_at, is_active)
  VALUES (_user_id, _access_code.id, _access_code.plan, now(), _expires_at, true)
  ON CONFLICT (user_id)
  DO UPDATE SET
    access_code_id = _access_code.id,
    plan = _access_code.plan,
    starts_at = now(),
    expires_at = _expires_at,
    is_active = true;
  
  RETURN json_build_object(
    'success', true,
    'plan', _access_code.plan,
    'expires_at', _expires_at,
    'duration_months', _access_code.duration_months
  );
END;
$$;

-- Function to check user subscription status
CREATE OR REPLACE FUNCTION public.get_user_subscription(_user_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _subscription RECORD;
  _days_remaining INTEGER;
BEGIN
  SELECT * INTO _subscription
  FROM public.user_subscriptions
  WHERE user_id = _user_id AND is_active = true;
  
  IF NOT FOUND THEN
    RETURN json_build_object(
      'has_subscription', false,
      'plan', 'free',
      'is_expired', false
    );
  END IF;
  
  -- Check if expired
  IF _subscription.expires_at IS NOT NULL AND _subscription.expires_at < now() THEN
    -- Mark as inactive
    UPDATE public.user_subscriptions
    SET is_active = false
    WHERE id = _subscription.id;
    
    RETURN json_build_object(
      'has_subscription', false,
      'plan', 'free',
      'is_expired', true,
      'expired_at', _subscription.expires_at
    );
  END IF;
  
  -- Calculate days remaining
  IF _subscription.expires_at IS NOT NULL THEN
    _days_remaining := EXTRACT(DAY FROM (_subscription.expires_at - now()));
  ELSE
    _days_remaining := NULL;
  END IF;
  
  RETURN json_build_object(
    'has_subscription', true,
    'plan', _subscription.plan,
    'expires_at', _subscription.expires_at,
    'days_remaining', _days_remaining,
    'expiring_soon', _days_remaining IS NOT NULL AND _days_remaining <= 7
  );
END;
$$;

-- Function to generate a random access code
CREATE OR REPLACE FUNCTION public.generate_access_code(
  _plan subscription_plan,
  _duration_months INTEGER,
  _created_by UUID
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  
  -- Set price based on plan and duration
  IF _plan = 'pro' THEN
    _price := 5000 * _duration_months;
  ELSIF _plan = 'premium' THEN
    _price := 10000 * _duration_months;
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
$$;