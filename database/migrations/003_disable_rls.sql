-- Disable Row Level Security for prototyping
-- This allows our backend to insert data without needing the secret service_role key
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE notebooks DISABLE ROW LEVEL SECURITY;
ALTER TABLE sources DISABLE ROW LEVEL SECURITY;
ALTER TABLE chunks DISABLE ROW LEVEL SECURITY;
ALTER TABLE messages DISABLE ROW LEVEL SECURITY;
ALTER TABLE quizzes DISABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts DISABLE ROW LEVEL SECURITY;
