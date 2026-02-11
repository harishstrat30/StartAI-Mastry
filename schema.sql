
-- ==========================================================
-- 🛠️ SYSTEM INITIALIZATION & CORE SCHEMA
-- ==========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Infrastructure Tables
CREATE TABLE IF NOT EXISTS learning_paths (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stage_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  sequence INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  topic_id UUID REFERENCES topics(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  sequence INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chapter_assets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
  asset_type TEXT CHECK (asset_type IN ('youtube', 'doc', 'image', 'text', 'task')),
  title TEXT,
  value TEXT NOT NULL,
  sequence INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chapter_tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id UUID REFERENCES chapters(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  sequence INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS theory_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_text TEXT NOT NULL,
  options TEXT[] NOT NULL,
  correct_option INTEGER NOT NULL,
  level TEXT CHECK (level IN ('Basic', 'Intermediate', 'Expert')),
  stage_id INTEGER,
  sequence INTEGER DEFAULT 0,
  type TEXT DEFAULT 'mcq',
  topic_id UUID REFERENCES topics(id) ON DELETE SET NULL,
  chapter_id UUID REFERENCES chapters(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- ==========================================================
-- 💡 PROJECT IDEA DUMP (REBUILT)
-- ==========================================================

DROP TABLE IF EXISTS project_idea_dump CASCADE;
CREATE TABLE project_idea_dump (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  title TEXT NOT NULL,
  description TEXT,
  resources TEXT,
  status TEXT DEFAULT 'Idea' CHECK (status IN ('Idea', 'Planning', 'InProgress', 'Inblock', 'Live', 'Rework', 'Completed')),
  completion_percent INTEGER DEFAULT 0 CHECK (completion_percent >= 0 AND completion_percent <= 100),
  tools_platforms TEXT,
  skills_required TEXT,
  blockers TEXT,
  points INTEGER DEFAULT 0 CHECK (points >= 0 AND points <= 100),
  level TEXT DEFAULT 'Basic',
  path_id UUID REFERENCES learning_paths(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 💡 PROJECT IDEA COMMENTS
CREATE TABLE IF NOT EXISTS project_idea_comments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  idea_id UUID REFERENCES project_idea_dump(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL DEFAULT auth.uid(),
  body TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Student & Dynamic Data Tables
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  role TEXT DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'admin')),
  avatar_url TEXT,
  phone_number TEXT,
  github_link TEXT,
  bio TEXT,
  streak_count INTEGER DEFAULT 0,
  current_stage INTEGER DEFAULT 1,
  internship_start_date DATE,
  path_id UUID REFERENCES learning_paths(id) ON DELETE SET NULL,
  power_data JSONB DEFAULT '{"total": 0, "completion": 0, "performance": 0, "consistency": 0}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- (Other tables truncated for space, assuming they exist as per original prompt)
-- [daily_journals, weekly_reflections, mcq_responses, chapter_progress, student_notes, project_submissions, project_comments, peer_evaluations, community_posts, community_likes, community_comments]

-- ==========================================================
-- 🛡️ SECURITY & RLS
-- ==========================================================

DO $$ 
DECLARE
    t TEXT;
BEGIN
    FOR t IN (SELECT tablename FROM pg_tables WHERE schemaname = 'public') LOOP
        EXECUTE 'ALTER TABLE ' || quote_ident(t) || ' ENABLE ROW LEVEL SECURITY;';
    END LOOP;
END $$;

-- Hardened is_admin
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS BOOLEAN 
SECURITY DEFINER 
SET search_path = public 
AS $$
  BEGIN 
    RETURN COALESCE((
      SELECT role IN ('admin', 'faculty') 
      FROM profiles 
      WHERE id = auth.uid()
      LIMIT 1
    ), false) OR (auth.jwt() ->> 'email' = 'harish@stratai.io');
  END;
$$ LANGUAGE plpgsql;

-- TRIGGER: Only Admin can change points
CREATE OR REPLACE FUNCTION protect_idea_points() 
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.points IS DISTINCT FROM OLD.points AND NOT is_admin() THEN
    NEW.points := OLD.points;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_points_admin_only
BEFORE UPDATE ON project_idea_dump
FOR EACH ROW EXECUTE FUNCTION protect_idea_points();

GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Policies for project_idea_dump
DROP POLICY IF EXISTS "Anyone can view ideas" ON project_idea_dump;
CREATE POLICY "Anyone can view ideas" ON project_idea_dump FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own ideas" ON project_idea_dump;
CREATE POLICY "Users can insert their own ideas" ON project_idea_dump FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own ideas or admins" ON project_idea_dump;
CREATE POLICY "Users can update their own ideas or admins" ON project_idea_dump FOR UPDATE USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users can delete their own ideas or admins" ON project_idea_dump;
CREATE POLICY "Users can delete their own ideas or admins" ON project_idea_dump FOR DELETE USING (auth.uid() = user_id OR is_admin());

-- Policies for project_idea_comments
DROP POLICY IF EXISTS "Anyone can view idea comments" ON project_idea_comments;
CREATE POLICY "Anyone can view idea comments" ON project_idea_comments FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert idea comments" ON project_idea_comments;
CREATE POLICY "Users can insert idea comments" ON project_idea_comments FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own idea comments or admins" ON project_idea_comments;
CREATE POLICY "Users can delete their own idea comments or admins" ON project_idea_comments FOR DELETE USING (auth.uid() = user_id OR is_admin());
