-- Create enum for business types
CREATE TYPE public.business_type AS ENUM (
  'commerce_general',
  'boutique_vetements', 
  'restaurant_bar',
  'pharmacie',
  'services'
);

-- Add business_type column to organizations
ALTER TABLE public.organizations 
ADD COLUMN business_type public.business_type NOT NULL DEFAULT 'commerce_general';

-- Add owner_name column to organizations
ALTER TABLE public.organizations 
ADD COLUMN owner_name TEXT;