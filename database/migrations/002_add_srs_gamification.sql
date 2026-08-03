-- 1. Spaced Repetition (SRS) Table
CREATE TABLE srs_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  chunk_id UUID REFERENCES chunks(id) ON DELETE CASCADE,
  next_review_date TIMESTAMP NOT NULL,
  interval_days INTEGER DEFAULT 1,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 2. Gamification and Ranking Stats Table
CREATE TABLE gamification_stats (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  xp_points INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  last_study_date DATE,
  rank TEXT DEFAULT 'Novice', -- Rank progression: Novice, Scholar, Master, Grandmaster, Sage
  matches_played INTEGER DEFAULT 0,
  matches_won INTEGER DEFAULT 0,
  badges JSONB DEFAULT '[]'
);

-- 3. Enable Row Level Security (RLS) - High Level Security
ALTER TABLE srs_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE gamification_stats ENABLE ROW LEVEL SECURITY;

-- 4. Strict Security Policies for SRS (Private to User)
CREATE POLICY "Users can view their own SRS reviews" 
ON srs_reviews FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own SRS reviews" 
ON srs_reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SRS reviews" 
ON srs_reviews FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own SRS reviews" 
ON srs_reviews FOR DELETE USING (auth.uid() = user_id);

-- 5. Security Policies for Gamification 
-- (Select is public so we can build Leaderboards and Multiplayer Matchmaking, but modifications are strict)
CREATE POLICY "Anyone can view gamification stats (for leaderboards)" 
ON gamification_stats FOR SELECT USING (true);

CREATE POLICY "Users can insert their own gamification stats" 
ON gamification_stats FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own gamification stats" 
ON gamification_stats FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
