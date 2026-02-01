-- Add super_admin to the app_role enum (first migration - must be separate)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';