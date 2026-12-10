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
  created_at: string;
}

export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  workspace_id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null; // YYYY-MM-DD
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
