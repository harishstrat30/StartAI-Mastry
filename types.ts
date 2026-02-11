
// Core data models for the n8n Mastery Terminal

export interface PowerData {
  completion: number;
  performance: number;
  consistency: number;
  total: number;
}

export interface Profile {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string;
  streak_count: number;
  current_stage: number;
  internship_start_date?: string | null;
  power_data: PowerData;
  path_id?: string | null;
  bio?: string;
  phone_number?: string;
  github_link?: string;
  created_at?: string;
}

export interface ProjectIdea {
  id: string;
  user_id: string;
  title: string;
  description: string;
  resources: string;
  status: 'Idea' | 'Planning' | 'InProgress' | 'Inblock' | 'Live' | 'Rework' | 'Completed';
  completion_percent: number;
  tools_platforms: string;
  skills_required: string;
  blockers: string;
  points: number;
  level: string;
  path_id?: string | null;
  created_at: string;
  profiles?: { full_name: string; avatar_url: string };
  comments?: ProjectIdeaComment[];
}

export interface ProjectIdeaComment {
  id: string;
  idea_id: string;
  user_id: string;
  body: string;
  created_at: string;
  profiles?: { full_name: string; avatar_url: string };
}

export interface DailyJournal {
  id: string;
  user_id: string;
  mood: string;
  learned_today: string;
  concept_clicked: string;
  difficulty_point: string;
  interesting_point: string;
  build_activity: string;
  next_step: string;
  created_at: string;
}

export interface WeeklyReflection {
  id: string;
  user_id: string;
  summary: string;
  strongest_learning: string;
  biggest_challenge: string;
  project_worked: string;
  project_failed: string;
  cohort_learning: string;
  confidence_score: number;
  next_week_focus: string;
  mentor_feedback: string;
  created_at: string;
}

export interface Topic {
  id: string;
  stage_id: number;
  title: string;
  description: string;
  sequence: number;
  created_at: string;
}

export interface Chapter {
  id: string;
  topic_id: string;
  title: string;
  description: string;
  sequence: number;
  created_at: string;
}

export interface ChapterAsset {
  id: string;
  chapter_id: string;
  asset_type: 'youtube' | 'doc' | 'image' | 'text' | 'task';
  title: string;
  value: string;
  sequence: number;
  created_at: string;
}

export interface ChapterTask {
  id: string;
  chapter_id: string;
  title: string;
  description: string;
  sequence: number;
  created_at: string;
}

export interface StudentNote {
  id: string;
  user_id: string;
  topic_id?: string | null;
  chapter_id?: string | null;
  content: string;
  tags: string[];
  links: { title: string; url: string }[];
  is_bookmarked: boolean;
  created_at: string;
}

export interface TheoryQuestion {
  id: string;
  question_text: string;
  options: string[];
  correct_option: number;
  level: 'Basic' | 'Intermediate' | 'Expert';
  stage_id: number;
  chapter_id?: string | null;
  sequence: number;
  type: string;
  created_at: string;
}

export interface MCQResponse {
  id: string;
  user_id: string;
  question_id: string;
  selected_option: number;
  is_correct: boolean;
  created_at: string;
}

export interface ProjectSubmission {
  id: string;
  user_id: string;
  user_name: string;
  project_id?: number;
  stage_level: number;
  definition: {
    objective: string;
    successFactors: string[];
    constraints: string[];
  };
  spine: Record<string, string>;
  reflection: string;
  loom_url: string;
  json_file_url?: string;
  status: 'pending' | 'cleared' | 'needs_fix';
  created_at: string;
  average_score?: number;
  eval_data?: any;
  path_id?: string | null;
  idea_id?: string | null;
}
