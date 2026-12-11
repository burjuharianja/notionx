export type PartnerTone = 'blush' | 'lavender';

export interface Profile {
  id: string;
  display_name: string;
  email?: string;
  avatar_url?: string | null;
  whatsapp_number?: string | null;
  tone: PartnerTone;
  created_at: string;
}

export interface Workspace {
  id: string;
  name: string;
  invite_code: string;
  anniversary_date?: string | null;
  special_event_title?: string | null;
  special_event_date?: string | null;
  love_note_content?: string | null;
  love_note_updated_by?: string | null;
  love_note_updated_at?: string | null;
  created_at: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskRepeatRule = 'none' | 'daily' | 'weekly';

export interface SubtaskItem {
  id: string;
  title: string;
  is_completed: boolean;
}

export interface Task {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null; // YYYY-MM-DD
  due_time: string | null; // HH:mm
  subtasks: SubtaskItem[];
  repeat_rule: TaskRepeatRule;
  assigned_to: string | null; // Profile id or null (unassigned)
  created_by: string; // Profile id
  reminder_sent_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  workspace_id: string;
  title: string;
  content: string;
  created_by: string; // Profile id
  created_at: string;
  updated_at: string;
}

export type BucketCategory =
  | 'Travel'
  | 'Food & Coffee'
  | 'Movies & Cozy'
  | 'Outdoors'
  | 'Together';

export interface BucketListItem {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  category: BucketCategory | '' | string;
  is_completed: boolean;
  created_by: string; // Profile id
  completed_at: string | null;
  created_at: string;
}

export interface Habit {
  id: string;
  workspace_id: string;
  title: string;
  icon: string;
  created_by: string | null;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  workspace_id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  created_at: string;
}

export interface ActivityItem {
  id: string;
  actor_id: string;
  action: string;
  target: string;
  created_at: string;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error';
}
