-- Add theme preference column to profiles
ALTER TABLE public.profiles 
ADD COLUMN theme_preference text DEFAULT 'system';