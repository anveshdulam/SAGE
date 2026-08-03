-- Migration: Add confidence tracking for Spaced Repetition (SRS)
-- This allows SAGE to track whether a student actually knew the answer or just guessed.

ALTER TABLE quiz_attempts
ADD COLUMN IF NOT EXISTS confidence TEXT CHECK (confidence IN ('Low', 'Medium', 'High'));
