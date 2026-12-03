export type StoryStatus = "discovered" | "developing" | "published" | "rejected";

export interface Story {
  id: string;
  title: string;
  campus_dept: string;
  status: StoryStatus;
  year_start: number;
  year_end: number;
  article_count: number;
  gri_tags: string;
  stars_tags: string;
  score_time_depth: number;
  score_institutionalization: number;
  score_tension: number;
  score_human_legacy: number;
  score_mrv_evidence: number;
  total_score: number;
  is_active: number;
  is_compliant: number;
  is_authorized: number;
  gap_analysis_json: string;
  created_at: string;
  updated_at: string;
}

export interface Article {
  id: number;
  wp_url: string;
  title: string;
  published_at: string;
  publish_year: number;
  campus: string;
  gri_tags: string;
  stars_tags: string;
  ai_summary: string;
  maturity_score: number;
  r2_thumb_key?: string;
  filter_status: string;
}

export interface ReviewLog {
  id: number;
  story_id: string;
  stage: string;
  reviewer: string;
  action: string;
  comment: string;
  created_at: string;
}
