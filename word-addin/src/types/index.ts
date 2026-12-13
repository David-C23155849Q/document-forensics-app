
export interface Assignment {
  id: number;
  title: string;
  course?: string;
  description?: string;
  instructions?: string;
  deadline?: string;
  status?: string;
  min_words?: number;
  max_words?: number;
  total_marks?: number;
}

export interface User {
  id?: number;
  username: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  role?: string;
}

export interface Submission {
  id: number;
  assignment?: number;
  status?: string;
  started_at?: string;
  submitted_at?: string | null;
  final_word_count?: number;
  final_character_count?: number;
}

export interface TrackingSession {
  id: number;
  submission: number;
  started_at?: string;
  ended_at?: string | null;
}
