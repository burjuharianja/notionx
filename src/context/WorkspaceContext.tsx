import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  MOCK_ACTIVITIES,
  MOCK_BUCKET_LIST,
  MOCK_NOTES,
  MOCK_PROFILES,
  MOCK_TASKS,
  MOCK_WORKSPACE,
} from '../data/mockData';
import type {
  ActivityItem,
  BucketCategory,
  BucketListItem,
  Note,
  Profile,
  Task,
  TaskPriority,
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
  assigned_to: string;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface BucketInput {
  title: string;
  description: string;
  category: BucketCategory | '';
}

interface WorkspaceContextValue {
  workspace: Workspace;
  profiles: Profile[];
  currentUser: Profile;
  partner: Profile;
  isSignedOut: boolean;
  tasks: Task[];
  notes: Note[];
  bucketList: BucketListItem[];
  activities: ActivityItem[];
  toasts: ToastItem[];
  quickAddOpen: boolean;
  setQuickAddOpen: (open: boolean) => void;
  getProfileById: (id: string) => Profile | undefined;
  showToast: (message: string, type?: 'success' | 'error') => void;
  dismissToast: (id: string) => void;
  // Task CRUD
  addTask: (input: TaskInput) => void;
  updateTask: (id: string, input: Partial<TaskInput>) => void;
  toggleTaskDone: (id: string) => void;
  deleteTask: (id: string) => void;
  // Note CRUD
  addNote: (input: NoteInput) => void;
  updateNote: (id: string, input: NoteInput) => void;
  deleteNote: (id: string) => void;
  // Bucket List CRUD
  addBucketItem: (input: BucketInput) => void;
  updateBucketItem: (id: string, input: BucketInput) => void;
  toggleBucketItem: (id: string) => void;
  deleteBucketItem: (id: string) => void;
  // Profile / session (mock for Phase 1)
  updateDisplayName: (name: string) => void;
  switchActivePartner: () => void;
  signOutMock: () => void;
  signInMock: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [workspace] = useState<Workspace>(MOCK_WORKSPACE);
  const [profiles, setProfiles] = useState<Profile[]>(MOCK_PROFILES);
  const [currentUserId, setCurrentUserId] = useState<string>(MOCK_PROFILES[0].id);
  const [isSignedOut, setIsSignedOut] = useState(false);

  const [tasks, setTasks] = useState<Task[]>(MOCK_TASKS);
  const [notes, setNotes] = useState<Note[]>(MOCK_NOTES);
  const [bucketList, setBucketList] = useState<BucketListItem[]>(MOCK_BUCKET_LIST);
  const [activities, setActivities] = useState<ActivityItem[]>(MOCK_ACTIVITIES);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const currentUser = useMemo(
    () => profiles.find((p) => p.id === currentUserId) ?? profiles[0],
    [profiles, currentUserId]
  );

  const partner = useMemo(
    () => profiles.find((p) => p.id !== currentUser.id) ?? profiles[1],
    [profiles, currentUser.id]
  );

  const getProfileById = useCallback(
    (id: string) => profiles.find((p) => p.id === id),
    [profiles]
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3200);
    },
    []
  );

  const pushActivity = useCallback(
    (action: string, target: string) => {
      const item: ActivityItem = {
        id: makeId('act'),
        actor_id: currentUser.id,
        action,
        target,
        created_at: new Date().toISOString(),
      };
      setActivities((prev) => [item, ...prev].slice(0, 12));
    },
    [currentUser.id]
  );

  // Tasks
  const addTask = useCallback(
    (input: TaskInput) => {
      const now = new Date().toISOString();
      const newTask: Task = {
        id: makeId('task'),
        workspace_id: workspace.id,
        ...input,
        created_by: currentUser.id,
        created_at: now,
        updated_at: now,
      };
      setTasks((prev) => [newTask, ...prev]);
      pushActivity('added task', input.title);
      showToast('Task added to Little Space');
    },
    [workspace.id, currentUser.id, pushActivity, showToast]
  );

  const updateTask = useCallback(
    (id: string, input: Partial<TaskInput>) => {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, ...input, updated_at: new Date().toISOString() }
            : task
        )
      );
      showToast('Task updated');
    },
    [showToast]
  );

  const toggleTaskDone = useCallback(
    (id: string) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== id) return task;
          const nextStatus: TaskStatus = task.status === 'done' ? 'todo' : 'done';
          if (nextStatus === 'done') {
            pushActivity('completed task', task.title);
          }
          return {
            ...task,
            status: nextStatus,
            updated_at: new Date().toISOString(),
          };
        })
      );
    },
    [pushActivity]
  );

  const deleteTask = useCallback(
    (id: string) => {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      showToast('Task deleted');
    },
    [showToast]
  );

  // Notes
  const addNote = useCallback(
    (input: NoteInput) => {
      const now = new Date().toISOString();
      const newNote: Note = {
        id: makeId('note'),
        workspace_id: workspace.id,
        title: input.title,
        content: input.content,
        created_by: currentUser.id,
        created_at: now,
        updated_at: now,
      };
      setNotes((prev) => [newNote, ...prev]);
      pushActivity('created note', input.title);
      showToast('Note saved');
    },
    [workspace.id, currentUser.id, pushActivity, showToast]
  );

  const updateNote = useCallback(
    (id: string, input: NoteInput) => {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === id
            ? { ...n, ...input, updated_at: new Date().toISOString() }
            : n
        )
      );
      pushActivity('updated note', input.title);
      showToast('Note updated');
    },
    [pushActivity, showToast]
  );

  const deleteNote = useCallback(
    (id: string) => {
      setNotes((prev) => prev.filter((n) => n.id !== id));
      showToast('Note deleted');
    },
    [showToast]
  );

  // Bucket List
  const addBucketItem = useCallback(
    (input: BucketInput) => {
      const newItem: BucketListItem = {
        id: makeId('bucket'),
        workspace_id: workspace.id,
        title: input.title,
        description: input.description,
        category: input.category,
        is_completed: false,
        created_by: currentUser.id,
        completed_at: null,
        created_at: new Date().toISOString(),
      };
      setBucketList((prev) => [newItem, ...prev]);
      pushActivity('added to bucket list', input.title);
      showToast('Added to your bucket list ♡');
    },
    [workspace.id, currentUser.id, pushActivity, showToast]
  );

  const updateBucketItem = useCallback(
    (id: string, input: BucketInput) => {
      setBucketList((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...input } : item))
      );
      showToast('Bucket list item updated');
    },
    [showToast]
  );

  const toggleBucketItem = useCallback(
    (id: string) => {
      setBucketList((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          const nextCompleted = !item.is_completed;
          if (nextCompleted) {
            pushActivity('checked off bucket list', item.title);
            showToast('Another memory made together ♡');
          }
          return {
            ...item,
            is_completed: nextCompleted,
            completed_at: nextCompleted ? new Date().toISOString() : null,
          };
        })
      );
    },
    [pushActivity, showToast]
  );

  const deleteBucketItem = useCallback(
    (id: string) => {
      setBucketList((prev) => prev.filter((item) => item.id !== id));
      showToast('Removed from bucket list');
    },
    [showToast]
  );

  // Profile & mock session
  const updateDisplayName = useCallback(
    (name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === currentUser.id ? { ...p, display_name: trimmed } : p
        )
      );
      showToast('Display name updated');
    },
    [currentUser.id, showToast]
  );

  const switchActivePartner = useCallback(() => {
    setCurrentUserId(partner.id);
    showToast(`Viewing workspace as ${partner.display_name}`);
  }, [partner.id, partner.display_name, showToast]);

  const signOutMock = useCallback(() => {
    setIsSignedOut(true);
  }, []);

  const signInMock = useCallback(() => {
    setIsSignedOut(false);
    showToast(`Welcome back, ${currentUser.display_name} ♡`);
  }, [currentUser.display_name, showToast]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      profiles,
      currentUser,
      partner,
      isSignedOut,
      tasks,
      notes,
      bucketList,
      activities,
      toasts,
      quickAddOpen,
      setQuickAddOpen,
      getProfileById,
      showToast,
      dismissToast,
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
      updateDisplayName,
      switchActivePartner,
      signOutMock,
      signInMock,
    }),
    [
      workspace,
      profiles,
      currentUser,
      partner,
      isSignedOut,
      tasks,
      notes,
      bucketList,
      activities,
      toasts,
      quickAddOpen,
      getProfileById,
      showToast,
      dismissToast,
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
      updateDisplayName,
      switchActivePartner,
      signOutMock,
      signInMock,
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
