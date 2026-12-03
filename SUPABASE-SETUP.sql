-- Run this one-time migration in Supabase > SQL Editor.
-- The students table created earlier needs a note column used by the app.
ALTER TABLE public.students
ADD COLUMN IF NOT EXISTS note TEXT;
