export interface Resume {
  id: string;
  title: string;
  content_text: string;
  created_at: string;
}

export interface JobApplication {
  id: string;
  company: string;
  job_title: string;
  job_url?: string;
  job_description?: string;
  status: 'saved' | 'applied' | 'phone_screen' | 'interview' | 'offer' | 'rejected' | 'accepted';
  match_score?: number;
  notes?: string;
  interview_date?: string;
  meeting_link?: string;
  contact_name?: string;
  contact_email?: string;
  created_at: string;
}

export interface ScanResult {
  id: string;
  resume_id: string;
  job_application_id: string;
  match_score: number;
  missing_keywords: string[];
  formatting_issues: string[];
  suggestions: string[];
  created_at: string;
}

export interface CoverLetter {
  id: string;
  job_application_id: string;
  content: string;
}

export interface UserProfile {
  id: string;
  full_name?: string;
  email: string;
  plan: string;
  scans_used: number;
  scans_limit: number;
}

export interface InterviewPrepQuestion {
  question: string;
  talkingPoints: string[];
}

export interface InterviewPrep {
  id: string;
  job_application_id: string;
  behavioral: InterviewPrepQuestion[];
  technical: InterviewPrepQuestion[];
  company_research: string[];
  elevator_pitch: string;
  created_at: string;
}
