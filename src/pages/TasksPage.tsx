import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  List,
  Columns3,
  Check,
  Calendar,
  Pencil,
  Trash2,
  CheckSquare,
  Repeat,
  ListChecks,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { EmptyState } from '../components/ui/EmptyState';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataErrorBanner, PageLoadingState } from '../components/ui/LoadingState';
import { TaskFormModal } from '../components/tasks/TaskFormModal';
import {
  compareTasksChronologically,
  formatTaskDueLabel,
  getTaskDueSoonLabel,
  getTodayISO,
  isTaskOverdue,
} from '../utils/date';
import type { Task, TaskPriority, TaskRepeatRule, TaskStatus } from '../types';

type ViewMode = 'list' | 'kanban';
type QuickFilter = 'all' | 'today' | 'overdue' | 'mine';

const STATUS_COLUMNS: {
  id: TaskStatus;
  label: string;
  dot: string;
  headerBg: string;
  headerText: string;
}[] = [
  {
    id: 'todo',
    label: 'To Do',
    dot: 'bg-blush',
    headerBg: 'bg-blush-soft border-blush-border',
    headerText: 'text-mauve',
  },
  {
    id: 'in_progress',
    label: 'In Progress',
    dot: 'bg-lavender',
    headerBg: 'bg-lavender-soft border-lavender-border',
    headerText: 'text-lavender',
  },
  {
    id: 'done',
    label: 'Done',
    dot: 'bg-sage',
    headerBg: 'bg-sage-soft border-sage-border',
    headerText: 'text-sage',
  },
];

const priorityTone: Record<TaskPriority, 'sage' | 'amber' | 'blush'> = {
  low: 'sage',
  medium: 'amber',
  high: 'blush',
};

const statusLabel: Record<TaskStatus, string> = {
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};

const statusTone: Record<TaskStatus, 'blush' | 'lavender' | 'sage'> = {
  todo: 'blush',
  in_progress: 'lavender',
  done: 'sage',
};

const repeatLabel: Record<TaskRepeatRule, string> = {
  none: '',
  daily: 'Harian',
  weekly: 'Mingguan',
};

export function TasksPage() {
  const {
    tasks,
    profiles,
    currentUser,
    loadingData,
    dataError,
    refreshData,
    getProfileById,
    toggleTaskDone,
    updateTask,
    deleteTask,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | 'all'>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [defaultStatus, setDefaultStatus] = useState<TaskStatus>('todo');
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const todayISO = getTodayISO();

  const quickCounts = useMemo(() => {
    const today = tasks.filter((t) => t.due_date === todayISO).length;
    const overdue = tasks.filter((t) =>
      isTaskOverdue(t.due_date, t.due_time, t.status === 'done')
    ).length;
    const mine = currentUser
      ? tasks.filter((t) => t.assigned_to === currentUser.id).length
      : 0;
    return { all: tasks.length, today, overdue, mine };
  }, [tasks, todayISO, currentUser]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks
      .filter((task) => {
        if (quickFilter === 'today' && task.due_date !== todayISO) return false;
        if (
          quickFilter === 'overdue' &&
          !isTaskOverdue(task.due_date, task.due_time, task.status === 'done')
        ) {
          return false;
        }
        if (
          quickFilter === 'mine' &&
          (!currentUser || task.assigned_to !== currentUser.id)
        ) {
          return false;
        }
        if (statusFilter !== 'all' && task.status !== statusFilter) return false;
        if (priorityFilter !== 'all' && task.priority !== priorityFilter)
          return false;
        if (assigneeFilter === 'unassigned') {
          if (task.assigned_to !== null) return false;
        } else if (
          assigneeFilter !== 'all' &&
          task.assigned_to !== assigneeFilter
        ) {
          return false;
        }
        if (
          q &&
          !task.title.toLowerCase().includes(q) &&
          !task.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort(compareTasksChronologically);
  }, [
    tasks,
    quickFilter,
    todayISO,
    currentUser,
    searchQuery,
    statusFilter,
    priorityFilter,
    assigneeFilter,
  ]);

  const openCreateModal = (status: TaskStatus = 'todo') => {
    setEditingTask(null);
    setDefaultStatus(status);
    setFormOpen(true);
  };

  const openEditModal = (task: Task) => {
    setEditingTask(task);
    setFormOpen(true);
  };

  const hasFilters =
    quickFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all' ||
    assigneeFilter !== 'all';

  const resetFilters = () => {
    setQuickFilter('all');
    setSearchQuery('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setAssigneeFilter('all');
  };

  const quickFilterPills: { id: QuickFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: quickCounts.all },
    { id: 'today', label: 'Hari Ini', count: quickCounts.today },
    { id: 'overdue', label: 'Terlewat', count: quickCounts.overdue },
    { id: 'mine', label: 'Tugas Saya', count: quickCounts.mine },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink">
            Shared <span className="italic font-normal text-blush">Tasks</span> ♡
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            Keep track of everyday errands, plans, and little reminders together.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* View Toggle */}
          <div className="inline-flex p-1 rounded-xl bg-surface border border-border-soft">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-blush-soft text-mauve'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-blush-soft text-mauve'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Kanban
            </button>
          </div>

          <Button variant="primary" size="md" onClick={() => openCreateModal()}>
            <Plus className="w-4 h-4" />
            New Task
          </Button>
        </div>
      </div>

      {dataError && (
        <DataErrorBanner message={dataError} onRetry={() => void refreshData()} />
      )}

      {/* Quick-Filter Pills Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {quickFilterPills.map((pill) => {
          const active = quickFilter === pill.id;
          const isOverduePill = pill.id === 'overdue' && pill.count > 0;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setQuickFilter(pill.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                active
                  ? 'bg-mauve text-white border-mauve shadow-xs'
                  : isOverduePill
                    ? 'bg-danger-soft text-danger border-danger/20 hover:border-danger/40'
                    : 'bg-surface text-ink-muted border-border-soft hover:text-mauve hover:border-blush-border'
              }`}
            >
              <span>{pill.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] font-semibold ${
                  active
                    ? 'bg-white/20 text-white'
                    : isOverduePill
                      ? 'bg-danger/15 text-danger'
                      : 'bg-cream text-ink-subtle'
                }`}
              >
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <Card padding="sm">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks by title or description..."
              className="w-full pl-9 pr-3.5 py-2 text-sm rounded-xl bg-cream border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush transition-colors"
            />
          </div>

          <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as TaskStatus | 'all')
              }
              className="px-3 py-2 text-xs font-medium rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush"
            >
              <option value="all">All Status</option>
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="done">Done</option>
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) =>
                setPriorityFilter(e.target.value as TaskPriority | 'all')
              }
              className="px-3 py-2 text-xs font-medium rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush"
            >
              <option value="all">All Priority</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>

            <select
              aria-label="Filter by assignee"
              value={assigneeFilter}
              onChange={(e) => setAssigneeFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium rounded-xl bg-cream border border-border-soft text-ink focus:outline-none focus:border-blush"
            >
              <option value="all">All Assignees</option>
              {profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.display_name}
                </option>
              ))}
              <option value="unassigned">Unassigned</option>
            </select>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Content */}
      {loadingData ? (
        <PageLoadingState label="Loading shared tasks..." />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-5 h-5" />}
          title={hasFilters ? 'No matching tasks' : 'No shared tasks yet'}
          description={
            hasFilters
              ? 'Try adjusting your quick filter, search, or dropdown selections.'
              : 'Create your first shared task to start organizing together.'
          }
          action={
            hasFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset Filters
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => openCreateModal()}>
                <Plus className="w-3.5 h-3.5" />
                Create Task
              </Button>
            )
          }
        />
      ) : viewMode === 'list' ? (
        /* LIST VIEW */
        <div className="space-y-2.5">
          {filteredTasks.map((task) => {
            const assignee = getProfileById(task.assigned_to);
            const creator = getProfileById(task.created_by);
            const isDone = task.status === 'done';
            const overdue = isTaskOverdue(task.due_date, task.due_time, isDone);
            const dueSoon = getTaskDueSoonLabel(
              task.due_date,
              task.due_time,
              isDone
            );
            const subtaskTotal = task.subtasks.length;
            const subtaskDone = task.subtasks.filter((s) => s.is_completed).length;

            return (
              <Card key={task.id} padding="sm" hoverable>
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => void toggleTaskDone(task.id)}
                    aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
                    className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      isDone
                        ? 'bg-blush border-blush text-white'
                        : 'border-border-soft bg-cream hover:border-blush'
                    }`}
                  >
                    {isDone && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3
                        className={`text-sm font-medium ${
                          isDone ? 'line-through text-ink-subtle' : 'text-ink'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <Badge tone={statusTone[task.status]}>
                        {statusLabel[task.status]}
                      </Badge>
                      <Badge tone={priorityTone[task.priority]}>
                        {task.priority}
                      </Badge>
                      {overdue && <Badge tone="danger">Terlewat</Badge>}
                      {dueSoon && <Badge tone="amber">{dueSoon}</Badge>}
                    </div>

                    {task.description && (
                      <p className="text-xs text-ink-muted mt-1 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 mt-2.5 text-xs text-ink-subtle">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overdue ? 'text-danger font-medium' : ''
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        {formatTaskDueLabel(task.due_date, task.due_time)}
                      </span>

                      {subtaskTotal > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cream border border-border-soft text-[11px] font-medium text-mauve">
                          <ListChecks className="w-3 h-3 text-blush" />✓{' '}
                          {subtaskDone}/{subtaskTotal}
                        </span>
                      )}

                      {task.repeat_rule !== 'none' && (
                        <span
                          title={`Berulang ${repeatLabel[task.repeat_rule]}`}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-lavender-soft border border-lavender-border text-[11px] font-medium text-lavender"
                        >
                          <Repeat className="w-3 h-3" />
                          {repeatLabel[task.repeat_rule]}
                        </span>
                      )}

                      {assignee ? (
                        <span className="inline-flex items-center gap-1.5 text-ink-muted">
                          <Avatar
                            name={assignee.display_name}
                            tone={assignee.tone}
                            size="xs"
                          />
                          <span>Assigned to {assignee.display_name}</span>
                        </span>
                      ) : (
                        <span>Unassigned</span>
                      )}

                      {creator && <span>Added by {creator.display_name}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      aria-label="Edit task"
                      className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-warm transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingTask(task)}
                      aria-label="Delete task"
                      className="p-1.5 rounded-lg text-ink-muted hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        /* KANBAN VIEW — smooth horizontal snap scroll on mobile, 3-column grid on md+ */
        <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible items-start">
          {STATUS_COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.id);
            return (
              <div
                key={col.id}
                className="w-[84vw] max-w-[320px] shrink-0 snap-center md:w-auto md:max-w-none rounded-2xl bg-surface border border-border-soft shadow-[var(--shadow-card)] p-3.5 space-y-3"
              >
                <div
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border ${col.headerBg}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${col.dot}`} />
                    <h2
                      className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${col.headerText}`}
                    >
                      {col.label}
                    </h2>
                    <span className="text-xs text-ink-muted">
                      ({colTasks.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(col.id)}
                    aria-label={`Add task to ${col.label}`}
                    className="p-1 rounded-lg text-ink-muted hover:text-mauve hover:bg-surface/80 transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {colTasks.length === 0 ? (
                  <div className="py-8 text-center text-xs text-ink-subtle rounded-xl border border-dashed border-border-soft bg-surface/50">
                    No tasks here
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((task) => {
                      const assignee = getProfileById(task.assigned_to);
                      const isDone = task.status === 'done';
                      const overdue = isTaskOverdue(
                        task.due_date,
                        task.due_time,
                        isDone
                      );
                      const dueSoon = getTaskDueSoonLabel(
                        task.due_date,
                        task.due_time,
                        isDone
                      );
                      const subtaskTotal = task.subtasks.length;
                      const subtaskDone = task.subtasks.filter(
                        (s) => s.is_completed
                      ).length;

                      return (
                        <Card key={task.id} padding="sm" hoverable>
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className={`text-sm font-medium leading-snug ${
                                isDone
                                  ? 'line-through text-ink-subtle'
                                  : 'text-ink'
                              }`}
                            >
                              {task.title}
                            </h3>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openEditModal(task)}
                                aria-label="Edit task"
                                className="p-1 rounded-lg text-ink-subtle hover:text-ink hover:bg-surface-warm cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingTask(task)}
                                aria-label="Delete task"
                                className="p-1 rounded-lg text-ink-subtle hover:text-danger hover:bg-danger-soft cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {task.description && (
                            <p className="text-xs text-ink-muted mt-1.5 line-clamp-2">
                              {task.description}
                            </p>
                          )}

                          {/* Time status, checklist & repeat indicators */}
                          {(overdue ||
                            dueSoon ||
                            subtaskTotal > 0 ||
                            task.repeat_rule !== 'none') && (
                            <div className="flex flex-wrap items-center gap-1.5 mt-2">
                              {overdue && <Badge tone="danger">Terlewat</Badge>}
                              {dueSoon && <Badge tone="amber">{dueSoon}</Badge>}
                              {subtaskTotal > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cream border border-border-soft text-[10px] font-medium text-mauve">
                                  ✓ {subtaskDone}/{subtaskTotal}
                                </span>
                              )}
                              {task.repeat_rule !== 'none' && (
                                <span
                                  title={`Berulang ${repeatLabel[task.repeat_rule]}`}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-lavender-soft border border-lavender-border text-[10px] font-medium text-lavender"
                                >
                                  <Repeat className="w-2.5 h-2.5" />
                                  {repeatLabel[task.repeat_rule]}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border-soft/70">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <Badge tone={priorityTone[task.priority]}>
                                {task.priority}
                              </Badge>
                              <span
                                className={`text-[11px] truncate ${
                                  overdue
                                    ? 'text-danger font-medium'
                                    : 'text-ink-subtle'
                                }`}
                              >
                                {formatTaskDueLabel(
                                  task.due_date,
                                  task.due_time
                                )}
                              </span>
                            </div>

                            {assignee && (
                              <Avatar
                                name={assignee.display_name}
                                tone={assignee.tone}
                                size="xs"
                              />
                            )}
                          </div>

                          {/* Quick move status buttons */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-1">
                            {STATUS_COLUMNS.filter((c) => c.id !== task.status).map(
                              (targetCol) => (
                                <button
                                  key={targetCol.id}
                                  type="button"
                                  onClick={() =>
                                    void updateTask(task.id, {
                                      status: targetCol.id,
                                    })
                                  }
                                  className="text-[11px] px-2 py-1 rounded-lg bg-cream border border-border-soft/80 text-ink-muted hover:text-ink hover:border-blush-border transition-colors cursor-pointer"
                                >
                                  Move to {targetCol.label}
                                </button>
                              )
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Task Modal */}
      <TaskFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        editingTask={editingTask}
        defaultStatus={defaultStatus}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={() => {
          if (deletingTask) void deleteTask(deletingTask.id);
        }}
        title="Delete this task?"
        message={`"${deletingTask?.title ?? ''}" will be removed from your shared workspace.`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
