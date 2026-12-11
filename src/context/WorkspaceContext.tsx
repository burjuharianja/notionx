import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { addDaysToISO, formatShortDate, getTodayISO } from '../utils/date';
import type {
  ActivityItem,
  BucketCategory,
  BucketListItem,
  Habit,
  HabitLog,
  Note,
  Profile,
  SubtaskItem,
  Task,
  TaskPriority,
  TaskRepeatRule,
  TaskStatus,
  ToastItem,
  Workspace,
} from '../types';

export interface TaskInput {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  due_time: string | null;
  subtasks: SubtaskItem[];
  repeat_rule: TaskRepeatRule;
  assigned_to: string | null;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface BucketInput {
  title: string;
  description: string;
  category: BucketCategory | '' | string;
}

interface WorkspaceContextValue {
  workspace: Workspace | null;
  profiles: Profile[];
  currentUser: Profile | null;
  partner: Profile | null;
  tasks: Task[];
  notes: Note[];
  bucketList: BucketListItem[];
  habits: Habit[];
  todayHabitLogs: HabitLog[];
  activities: ActivityItem[];
  loadingData: boolean;
  dataError: string | null;
  toasts: ToastItem[];
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  getProfileById: (id: string | null | undefined) => Profile | undefined;
  showToast: (message: string, type?: 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  refreshData: () => Promise<void>;
  // Task CRUD
  addTask: (input: TaskInput) => Promise<boolean>;
  updateTask: (id: string, input: Partial<TaskInput>) => Promise<boolean>;
  toggleTaskDone: (id: string) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;
  // Note CRUD
  addNote: (input: NoteInput) => Promise<boolean>;
  updateNote: (id: string, input: NoteInput) => Promise<boolean>;
  deleteNote: (id: string) => Promise<boolean>;
  // Bucket List CRUD
  addBucketItem: (input: BucketInput) => Promise<boolean>;
  updateBucketItem: (id: string, input: BucketInput) => Promise<boolean>;
  toggleBucketItem: (id: string) => Promise<boolean>;
  deleteBucketItem: (id: string) => Promise<boolean>;
  // Habit Tracker CRUD
  addHabit: (title: string, icon?: string) => Promise<boolean>;
  deleteHabit: (id: string) => Promise<boolean>;
  toggleMyHabitToday: (habitId: string) => Promise<boolean>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const makeToastId = () =>
  `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const exists = list.some((x) => x.id === item.id);
  if (exists) {
    return list.map((x) => (x.id === item.id ? item : x));
  }
  return [item, ...list];
}

function normalizeTask(raw: Task): Task {
  return {
    ...raw,
    due_time: raw.due_time ?? null,
    subtasks: Array.isArray(raw.subtasks) ? raw.subtasks : [],
    repeat_rule:
      raw.repeat_rule === 'daily' || raw.repeat_rule === 'weekly'
        ? raw.repeat_rule
        : 'none',
  };
}

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const {
    user,
    profile: authProfile,
    partnerProfile,
    workspace,
    refreshWorkspace,
    applyWorkspaceUpdate,
  } = useAuth();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [bucketList, setBucketList] = useState<BucketListItem[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [todayHabitLogs, setTodayHabitLogs] = useState<HabitLog[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const currentUser = useMemo<Profile | null>(() => {
    if (!user) return null;
    return {
      id: user.id,
      display_name:
        authProfile?.display_name ?? user.email?.split('@')[0] ?? 'You',
      email: user.email,
      avatar_url: authProfile?.avatar_url ?? null,
      tone: 'blush',
      created_at: authProfile?.created_at ?? user.created_at,
    };
  }, [user, authProfile]);

  const partner = useMemo<Profile | null>(() => {
    if (!partnerProfile) return null;
    return {
      id: partnerProfile.id,
      display_name: partnerProfile.display_name,
      avatar_url: partnerProfile.avatar_url,
      tone: 'lavender',
      created_at: partnerProfile.created_at,
    };
  }, [partnerProfile]);

  const profiles = useMemo<Profile[]>(() => {
    const list: Profile[] = [];
    if (currentUser) list.push(currentUser);
    if (partner) list.push(partner);
    return list;
  }, [currentUser, partner]);

  const getProfileById = useCallback(
    (id: string | null | undefined) => {
      if (!id) return undefined;
      return profiles.find((p) => p.id === id);
    },
    [profiles]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      const id = makeToastId();
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3400);
    },
    []
  );

  // Fetch all workspace entities from Supabase
  const fetchWorkspaceData = useCallback(
    async (wsId: string, silent = false) => {
      if (!supabase) return;
      if (!silent) {
        setLoadingData(true);
      }
      setDataError(null);

      try {
        const todayISO = getTodayISO();
        const [tasksRes, notesRes, bucketRes, habitsRes, logsRes] =
          await Promise.all([
            supabase
              .from('tasks')
              .select('*')
              .eq('workspace_id', wsId)
              .order('created_at', { ascending: false }),
            supabase
              .from('notes')
              .select('*')
              .eq('workspace_id', wsId)
              .order('updated_at', { ascending: false }),
            supabase
              .from('bucket_list')
              .select('*')
              .eq('workspace_id', wsId)
              .order('created_at', { ascending: false }),
            supabase
              .from('habits')
              .select('*')
              .eq('workspace_id', wsId)
              .order('created_at', { ascending: true }),
            supabase
              .from('habit_logs')
              .select('*')
              .eq('workspace_id', wsId)
              .eq('log_date', todayISO),
          ]);

        const firstErr =
          tasksRes.error ?? notesRes.error ?? bucketRes.error ?? null;
        if (firstErr) {
          setDataError(firstErr.message);
          return;
        }

        setTasks(((tasksRes.data ?? []) as Task[]).map(normalizeTask));
        setNotes((notesRes.data ?? []) as Note[]);
        setBucketList((bucketRes.data ?? []) as BucketListItem[]);
        if (!habitsRes.error) {
          setHabits((habitsRes.data ?? []) as Habit[]);
        }
        if (!logsRes.error) {
          setTodayHabitLogs((logsRes.data ?? []) as HabitLog[]);
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unexpected error loading data.';
        setDataError(message);
      } finally {
        if (!silent) {
          setLoadingData(false);
        }
      }
    },
    []
  );

  const refreshData = useCallback(async () => {
    if (!workspace?.id) return;
    await fetchWorkspaceData(workspace.id, false);
  }, [workspace?.id, fetchWorkspaceData]);

  // Initial load + Realtime subscriptions + window focus sync
  useEffect(() => {
    const wsId = workspace?.id;
    if (!wsId || !supabase) {
      setTasks([]);
      setNotes([]);
      setBucketList([]);
      setHabits([]);
      setTodayHabitLogs([]);
      setDataError(null);
      setLoadingData(false);
      return;
    }

    void fetchWorkspaceData(wsId, false);

    const client = supabase;
    const channel = client
      .channel(`workspace-sync-${wsId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tasks',
          filter: `workspace_id=eq.${wsId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setTasks((prev) => prev.filter((t) => t.id !== oldId));
            }
          } else if (payload.new) {
            setTasks((prev) =>
              upsertById(prev, normalizeTask(payload.new as Task))
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notes',
          filter: `workspace_id=eq.${wsId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setNotes((prev) => prev.filter((n) => n.id !== oldId));
            }
          } else if (payload.new) {
            setNotes((prev) => upsertById(prev, payload.new as Note));
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bucket_list',
          filter: `workspace_id=eq.${wsId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setBucketList((prev) => prev.filter((b) => b.id !== oldId));
            }
          } else if (payload.new) {
            setBucketList((prev) =>
              upsertById(prev, payload.new as BucketListItem)
            );
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workspace_members',
          filter: `workspace_id=eq.${wsId}`,
        },
        () => {
          void refreshWorkspace();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'workspaces',
          filter: `id=eq.${wsId}`,
        },
        (payload) => {
          if (payload.new) {
            applyWorkspaceUpdate(payload.new as Workspace);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'habits',
          filter: `workspace_id=eq.${wsId}`,
        },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const oldId = (payload.old as { id?: string })?.id;
            if (oldId) {
              setHabits((prev) => prev.filter((h) => h.id !== oldId));
              setTodayHabitLogs((prev) =>
                prev.filter((l) => l.habit_id !== oldId)
              );
            }
          } else if (payload.new) {
            const nextHabit = payload.new as Habit;
            setHabits((prev) => {
              const exists = prev.some((h) => h.id === nextHabit.id);
              return exists
                ? prev.map((h) => (h.id === nextHabit.id ? nextHabit : h))
                : [...prev, nextHabit];
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'habit_logs',
          filter: `workspace_id=eq.${wsId}`,
        },
        (payload) => {
          const todayISO = getTodayISO();
          if (payload.eventType === 'DELETE') {
            const oldRow = payload.old as Partial<HabitLog>;
            if (oldRow?.id) {
              setTodayHabitLogs((prev) =>
                prev.filter((l) => l.id !== oldRow.id)
              );
            }
          } else if (payload.new) {
            const nextLog = payload.new as HabitLog;
            if (nextLog.log_date === todayISO) {
              setTodayHabitLogs((prev) => upsertById(prev, nextLog));
            }
          }
        }
      )
      .subscribe();

    // Auto-refetch fallback when tab regains focus
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchWorkspaceData(wsId, true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      void client.removeChannel(channel);
    };
  }, [workspace?.id, fetchWorkspaceData, refreshWorkspace, applyWorkspaceUpdate]);

  // Derive real shared activity summary from tasks, notes, and bucket list
  const activities = useMemo<ActivityItem[]>(() => {
    const items: ActivityItem[] = [];

    for (const task of tasks) {
      if (task.status === 'done') {
        items.push({
          id: `task-done-${task.id}`,
          actor_id: task.assigned_to ?? task.created_by,
          action: 'completed task',
          target: task.title,
          created_at: task.updated_at,
        });
      } else {
        items.push({
          id: `task-add-${task.id}`,
          actor_id: task.created_by,
          action: 'added task',
          target: task.title,
          created_at: task.created_at,
        });
      }
    }

    for (const note of notes) {
      const wasUpdated = note.updated_at !== note.created_at;
      items.push({
        id: `note-${note.id}`,
        actor_id: note.created_by,
        action: wasUpdated ? 'updated note' : 'created note',
        target: note.title,
        created_at: note.updated_at,
      });
    }

    for (const b of bucketList) {
      if (b.is_completed && b.completed_at) {
        items.push({
          id: `bucket-done-${b.id}`,
          actor_id: b.created_by,
          action: 'checked off bucket list',
          target: b.title,
          created_at: b.completed_at,
        });
      } else {
        items.push({
          id: `bucket-add-${b.id}`,
          actor_id: b.created_by,
          action: 'added to bucket list',
          target: b.title,
          created_at: b.created_at,
        });
      }
    }

    return items
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 10);
  }, [tasks, notes, bucketList]);

  // ---------------- TASK CRUD ----------------
  const spawnNextRecurringTask = useCallback(
    async (completedTask: Task) => {
      if (!supabase || !workspace?.id || !user?.id) return;
      if (
        completedTask.repeat_rule !== 'daily' &&
        completedTask.repeat_rule !== 'weekly'
      ) {
        return;
      }

      const baseDate = completedTask.due_date || getTodayISO();
      const offsetDays = completedTask.repeat_rule === 'daily' ? 1 : 7;
      const nextDueDate = addDaysToISO(baseDate, offsetDays);
      const resetSubtasks: SubtaskItem[] = completedTask.subtasks.map((s) => ({
        ...s,
        is_completed: false,
      }));

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          workspace_id: workspace.id,
          title: completedTask.title,
          description: completedTask.description,
          status: 'todo',
          priority: completedTask.priority,
          due_date: nextDueDate,
          due_time: completedTask.due_time || null,
          subtasks: resetSubtasks,
          repeat_rule: completedTask.repeat_rule,
          assigned_to: completedTask.assigned_to || null,
          created_by: user.id,
        })
        .select('*')
        .single();

      if (!error && data) {
        setTasks((prev) => upsertById(prev, normalizeTask(data as Task)));
        showToast(
          `Jadwal berikutnya otomatis dibuat (${formatShortDate(nextDueDate)}) ♡`
        );
      }
    },
    [workspace?.id, user?.id, showToast]
  );

  const addTask = useCallback(
    async (input: TaskInput): Promise<boolean> => {
      if (!supabase || !workspace?.id || !user?.id) {
        showToast('Workspace not ready yet', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('tasks')
        .insert({
          workspace_id: workspace.id,
          title: input.title.trim(),
          description: input.description.trim(),
          status: input.status,
          priority: input.priority,
          due_date: input.due_date || null,
          due_time: input.due_time || null,
          subtasks: input.subtasks ?? [],
          repeat_rule: input.repeat_rule ?? 'none',
          assigned_to: input.assigned_to || null,
          created_by: user.id,
        })
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to add task', 'error');
        return false;
      }

      setTasks((prev) => upsertById(prev, normalizeTask(data as Task)));
      showToast('Task added to Little Space');
      return true;
    },
    [workspace?.id, user?.id, showToast]
  );

  const updateTask = useCallback(
    async (id: string, input: Partial<TaskInput>): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const previous = tasks.find((t) => t.id === id);

      const patch: Record<string, unknown> = {};
      if (input.title !== undefined) patch.title = input.title.trim();
      if (input.description !== undefined)
        patch.description = input.description.trim();
      if (input.status !== undefined) patch.status = input.status;
      if (input.priority !== undefined) patch.priority = input.priority;
      if (input.due_date !== undefined) patch.due_date = input.due_date || null;
      if (input.due_time !== undefined) patch.due_time = input.due_time || null;
      if (input.subtasks !== undefined) patch.subtasks = input.subtasks;
      if (input.repeat_rule !== undefined)
        patch.repeat_rule = input.repeat_rule;
      if (input.assigned_to !== undefined)
        patch.assigned_to = input.assigned_to || null;

      const { data, error } = await supabase
        .from('tasks')
        .update(patch)
        .eq('id', id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to update task', 'error');
        return false;
      }

      const updatedTask = normalizeTask(data as Task);
      setTasks((prev) => upsertById(prev, updatedTask));
      showToast('Task updated');

      if (
        previous &&
        previous.status !== 'done' &&
        updatedTask.status === 'done' &&
        updatedTask.repeat_rule !== 'none'
      ) {
        void spawnNextRecurringTask(updatedTask);
      }

      return true;
    },
    [tasks, workspace?.id, showToast, spawnNextRecurringTask]
  );

  const toggleTaskDone = useCallback(
    async (id: string): Promise<boolean> => {
      const target = tasks.find((t) => t.id === id);
      if (!target || !supabase || !workspace?.id) return false;

      const nextStatus: TaskStatus = target.status === 'done' ? 'todo' : 'done';
      // Optimistic update
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: nextStatus } : t))
      );

      const { data, error } = await supabase
        .from('tasks')
        .update({ status: nextStatus })
        .eq('id', id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        // Revert on error
        setTasks((prev) => prev.map((t) => (t.id === id ? target : t)));
        showToast(error?.message ?? 'Failed to update task status', 'error');
        return false;
      }

      const savedTask = normalizeTask(data as Task);
      setTasks((prev) => upsertById(prev, savedTask));

      if (nextStatus === 'done') {
        if (savedTask.repeat_rule !== 'none') {
          await spawnNextRecurringTask(savedTask);
        } else {
          showToast('Task completed ♡');
        }
      }
      return true;
    },
    [tasks, workspace?.id, showToast, spawnNextRecurringTask]
  );

  const deleteTask = useCallback(
    async (id: string): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', id)
        .eq('workspace_id', workspace.id);

      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast('Task deleted');
      return true;
    },
    [workspace?.id, showToast]
  );

  // ---------------- NOTE CRUD ----------------
  const addNote = useCallback(
    async (input: NoteInput): Promise<boolean> => {
      if (!supabase || !workspace?.id || !user?.id) {
        showToast('Workspace not ready yet', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('notes')
        .insert({
          workspace_id: workspace.id,
          title: input.title.trim(),
          content: input.content.trim(),
          created_by: user.id,
        })
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to save note', 'error');
        return false;
      }

      setNotes((prev) => upsertById(prev, data as Note));
      showToast('Note saved');
      return true;
    },
    [workspace?.id, user?.id, showToast]
  );

  const updateNote = useCallback(
    async (id: string, input: NoteInput): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { data, error } = await supabase
        .from('notes')
        .update({
          title: input.title.trim(),
          content: input.content.trim(),
        })
        .eq('id', id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to update note', 'error');
        return false;
      }

      setNotes((prev) => upsertById(prev, data as Note));
      showToast('Note updated');
      return true;
    },
    [workspace?.id, showToast]
  );

  const deleteNote = useCallback(
    async (id: string): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id)
        .eq('workspace_id', workspace.id);

      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast('Note deleted');
      return true;
    },
    [workspace?.id, showToast]
  );

  // ---------------- BUCKET LIST CRUD ----------------
  const addBucketItem = useCallback(
    async (input: BucketInput): Promise<boolean> => {
      if (!supabase || !workspace?.id || !user?.id) {
        showToast('Workspace not ready yet', 'error');
        return false;
      }

      const { data, error } = await supabase
        .from('bucket_list')
        .insert({
          workspace_id: workspace.id,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category || '',
          is_completed: false,
          created_by: user.id,
          completed_at: null,
        })
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to add bucket list item', 'error');
        return false;
      }

      setBucketList((prev) => upsertById(prev, data as BucketListItem));
      showToast('Added to your bucket list ♡');
      return true;
    },
    [workspace?.id, user?.id, showToast]
  );

  const updateBucketItem = useCallback(
    async (id: string, input: BucketInput): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { data, error } = await supabase
        .from('bucket_list')
        .update({
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category || '',
        })
        .eq('id', id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to update item', 'error');
        return false;
      }

      setBucketList((prev) => upsertById(prev, data as BucketListItem));
      showToast('Bucket list item updated');
      return true;
    },
    [workspace?.id, showToast]
  );

  const toggleBucketItem = useCallback(
    async (id: string): Promise<boolean> => {
      const target = bucketList.find((item) => item.id === id);
      if (!target || !supabase || !workspace?.id) return false;

      const nextCompleted = !target.is_completed;
      const nextCompletedAt = nextCompleted ? new Date().toISOString() : null;

      // Optimistic update
      setBucketList((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                is_completed: nextCompleted,
                completed_at: nextCompletedAt,
              }
            : item
        )
      );

      const { data, error } = await supabase
        .from('bucket_list')
        .update({
          is_completed: nextCompleted,
          completed_at: nextCompletedAt,
        })
        .eq('id', id)
        .eq('workspace_id', workspace.id)
        .select('*')
        .single();

      if (error || !data) {
        // Revert on error
        setBucketList((prev) => prev.map((i) => (i.id === id ? target : i)));
        showToast(error?.message ?? 'Failed to update bucket list', 'error');
        return false;
      }

      setBucketList((prev) => upsertById(prev, data as BucketListItem));
      if (nextCompleted) {
        showToast('Another memory made together ♡');
      }
      return true;
    },
    [bucketList, workspace?.id, showToast]
  );

  const deleteBucketItem = useCallback(
    async (id: string): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { error } = await supabase
        .from('bucket_list')
        .delete()
        .eq('id', id)
        .eq('workspace_id', workspace.id);

      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      setBucketList((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed from bucket list');
      return true;
    },
    [workspace?.id, showToast]
  );

  // ---------------- HABIT TRACKER CRUD ----------------
  const addHabit = useCallback(
    async (title: string, icon = '♡'): Promise<boolean> => {
      if (!supabase || !workspace?.id || !user?.id) {
        showToast('Workspace not ready yet', 'error');
        return false;
      }

      const trimmed = title.trim();
      if (!trimmed) return false;

      const { data, error } = await supabase
        .from('habits')
        .insert({
          workspace_id: workspace.id,
          title: trimmed,
          icon: icon.trim() || '♡',
          created_by: user.id,
        })
        .select('*')
        .single();

      if (error || !data) {
        showToast(error?.message ?? 'Failed to add habit', 'error');
        return false;
      }

      const created = data as Habit;
      setHabits((prev) =>
        prev.some((h) => h.id === created.id) ? prev : [...prev, created]
      );
      showToast('Ritual harian ditambahkan ♡');
      return true;
    },
    [workspace?.id, user?.id, showToast]
  );

  const deleteHabit = useCallback(
    async (id: string): Promise<boolean> => {
      if (!supabase || !workspace?.id) return false;

      const { error } = await supabase
        .from('habits')
        .delete()
        .eq('id', id)
        .eq('workspace_id', workspace.id);

      if (error) {
        showToast(error.message, 'error');
        return false;
      }

      setHabits((prev) => prev.filter((h) => h.id !== id));
      setTodayHabitLogs((prev) => prev.filter((l) => l.habit_id !== id));
      showToast('Habit dihapus');
      return true;
    },
    [workspace?.id, showToast]
  );

  const toggleMyHabitToday = useCallback(
    async (habitId: string): Promise<boolean> => {
      if (!supabase || !workspace?.id || !user?.id) return false;

      const todayISO = getTodayISO();
      const existing = todayHabitLogs.find(
        (l) =>
          l.habit_id === habitId &&
          l.user_id === user.id &&
          l.log_date === todayISO
      );

      if (existing) {
        setTodayHabitLogs((prev) => prev.filter((l) => l.id !== existing.id));
        const { error } = await supabase
          .from('habit_logs')
          .delete()
          .eq('id', existing.id)
          .eq('user_id', user.id);

        if (error) {
          setTodayHabitLogs((prev) => upsertById(prev, existing));
          showToast(error.message, 'error');
          return false;
        }
        return true;
      }

      const tempId = `temp-${Date.now()}`;
      const optimisticLog: HabitLog = {
        id: tempId,
        habit_id: habitId,
        workspace_id: workspace.id,
        user_id: user.id,
        log_date: todayISO,
        created_at: new Date().toISOString(),
      };
      setTodayHabitLogs((prev) => [...prev, optimisticLog]);

      const { data, error } = await supabase
        .from('habit_logs')
        .insert({
          habit_id: habitId,
          workspace_id: workspace.id,
          user_id: user.id,
          log_date: todayISO,
        })
        .select('*')
        .single();

      if (error || !data) {
        setTodayHabitLogs((prev) => prev.filter((l) => l.id !== tempId));
        showToast(error?.message ?? 'Failed to log habit', 'error');
        return false;
      }

      const saved = data as HabitLog;
      setTodayHabitLogs((prev) => {
        const withoutTemp = prev.filter((l) => l.id !== tempId);
        return upsertById(withoutTemp, saved);
      });
      return true;
    },
    [workspace?.id, user?.id, todayHabitLogs, showToast]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      profiles,
      currentUser,
      partner,
      tasks,
      notes,
      bucketList,
      habits,
      todayHabitLogs,
      activities,
      loadingData,
      dataError,
      toasts,
      quickAddOpen,
      setQuickAddOpen,
      getProfileById,
      showToast,
      dismissToast,
      refreshData,
      addTask,
      updateTask,
      toggleTaskDone,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      addBucketItem,
      updateBucketItem,
      toggleBucketItem,
      deleteBucketItem,
      addHabit,
      deleteHabit,
      toggleMyHabitToday,
    }),
    [
      workspace,
      profiles,
      currentUser,
      partner,
      tasks,
      notes,
      bucketList,
      habits,
      todayHabitLogs,
      activities,
      loadingData,
      dataError,
      toasts,
      quickAddOpen,
      getProfileById,
      showToast,
      dismissToast,
      refreshData,
      addTask,
      updateTask,
      toggleTaskDone,
      deleteTask,
      addNote,
      updateNote,
      deleteNote,
      addBucketItem,
      updateBucketItem,
      toggleBucketItem,
      deleteBucketItem,
      addHabit,
      deleteHabit,
      toggleMyHabitToday,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used within WorkspaceProvider');
  }
  return ctx;
}
