import { Link } from 'react-router-dom';
import {
  Plus,
  Calendar,
  Check,
  ArrowRight,
  Clock,
  StickyNote,
  Sparkles,
  Activity,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { ProgressBar } from '../components/ui/ProgressBar';
import { DataErrorBanner, PageLoadingState } from '../components/ui/LoadingState';
import {
  formatLongDate,
  formatRelativeTime,
  formatShortDate,
  getTodayISO,
} from '../utils/date';
import type { TaskPriority } from '../types';

const priorityTone: Record<TaskPriority, 'sage' | 'amber' | 'blush'> = {
  low: 'sage',
  medium: 'amber',
  high: 'blush',
};

export function DashboardPage() {
  const {
    currentUser,
    partner,
    tasks,
    notes,
    bucketList,
    activities,
    loadingData,
    dataError,
    refreshData,
    getProfileById,
    toggleTaskDone,
    setQuickAddOpen,
  } = useWorkspace();

  const todayISO = getTodayISO();

  const todaysTasks = tasks.filter((t) => t.due_date === todayISO);
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'done' && t.due_date && t.due_date > todayISO)
    .sort((a, b) => (a.due_date ?? '').localeCompare(b.due_date ?? ''))
    .slice(0, 4);

  const completedCount = tasks.filter((t) => t.status === 'done').length;
  const totalTasks = tasks.length;
  const completionPct =
    totalTasks === 0 ? 0 : Math.round((completedCount / totalTasks) * 100);

  const bucketCompleted = bucketList.filter((b) => b.is_completed).length;
  const recentNotes = [...notes]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 3);

  const myName = currentUser?.display_name ?? 'there';

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-ink-subtle uppercase tracking-wider">
            {formatLongDate()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-ink mt-1">
            Hello, you two! ♡
          </h1>
          <p className="text-sm text-ink-muted mt-1">
            {partner
              ? `Let's make today a little better, ${myName} & ${partner.display_name}.`
              : `Let's make today a little better, ${myName}. Invite your partner in Settings anytime.`}
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setQuickAddOpen(true)}
          className="self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Quick Add Task
        </Button>
      </section>

      {dataError && (
        <DataErrorBanner message={dataError} onRetry={() => void refreshData()} />
      )}

      {loadingData ? (
        <PageLoadingState label="Loading your shared space..." />
      ) : (
        <>
          {/* Progress & Summary Row */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="sm:col-span-2 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-ink-muted">
                    Shared Task Progress
                  </p>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-display text-2xl font-medium text-ink">
                      {completionPct}%
                    </span>
                    <span className="text-xs text-ink-muted">
                      {completedCount} of {totalTasks} tasks completed
                    </span>
                  </div>
                </div>
                <Badge tone="sage">
                  {tasks.filter((t) => t.status === 'in_progress').length} in
                  progress
                </Badge>
              </div>
              <ProgressBar value={completionPct} tone="blush" />
            </Card>

            <Card className="flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-muted">Bucket List</p>
                <span className="w-7 h-7 rounded-xl bg-lavender-soft text-lavender flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5" />
                </span>
              </div>
              <div>
                <p className="font-display text-2xl font-medium text-ink">
                  {bucketCompleted}{' '}
                  <span className="text-sm font-sans font-normal text-ink-muted">
                    / {bucketList.length} done
                  </span>
                </p>
                <Link
                  to="/bucket-list"
                  className="inline-flex items-center gap-1 text-xs font-medium text-lavender hover:underline mt-1"
                >
                  See our plans <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </Card>
          </section>

          {/* Main Two-Column Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Today's Tasks + Recent Notes */}
            <div className="lg:col-span-2 space-y-6">
              {/* Today's Tasks */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blush" />
                    <h2 className="font-display text-base font-medium text-ink">
                      Today&apos;s Tasks
                    </h2>
                    <Badge tone="neutral">{todaysTasks.length}</Badge>
                  </div>
                  <Link
                    to="/tasks"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-blush transition-colors"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {todaysTasks.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="text-sm text-ink-muted">
                      Nothing scheduled for today yet.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3"
                      onClick={() => setQuickAddOpen(true)}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add a task for today
                    </Button>
                  </div>
                ) : (
                  <ul className="divide-y divide-border-soft/70">
                    {todaysTasks.map((task) => {
                      const assignee = getProfileById(task.assigned_to);
                      const isDone = task.status === 'done';
                      return (
                        <li
                          key={task.id}
                          className="py-3 first:pt-0 last:pb-0 flex items-start gap-3"
                        >
                          <button
                            type="button"
                            onClick={() => void toggleTaskDone(task.id)}
                            aria-label={
                              isDone
                                ? 'Mark task incomplete'
                                : 'Mark task complete'
                            }
                            className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                              isDone
                                ? 'bg-sage border-sage text-white'
                                : 'border-border-soft bg-cream hover:border-blush'
                            }`}
                          >
                            {isDone && (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <p
                              className={`text-sm font-medium leading-snug ${
                                isDone
                                  ? 'line-through text-ink-subtle'
                                  : 'text-ink'
                              }`}
                            >
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="text-xs text-ink-muted mt-0.5 line-clamp-1">
                                {task.description}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Badge tone={priorityTone[task.priority]}>
                              {task.priority}
                            </Badge>
                            {assignee && (
                              <Avatar
                                name={assignee.display_name}
                                tone={assignee.tone}
                                size="xs"
                              />
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              {/* Recently Added Notes */}
              <Card>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <StickyNote className="w-4 h-4 text-lavender" />
                    <h2 className="font-display text-base font-medium text-ink">
                      Recently Added Notes
                    </h2>
                  </div>
                  <Link
                    to="/notes"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-lavender transition-colors"
                  >
                    All notes <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {recentNotes.length === 0 ? (
                  <p className="text-sm text-ink-muted py-6 text-center">
                    No notes yet. Save little ideas and memories together.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {recentNotes.map((note) => {
                      const author = getProfileById(note.created_by);
                      return (
                        <Link
                          key={note.id}
                          to="/notes"
                          className="group block p-3.5 rounded-2xl bg-cream border border-border-soft/80 hover:border-lavender-border transition-colors"
                        >
                          <h3 className="text-sm font-medium text-ink group-hover:text-lavender transition-colors line-clamp-1">
                            {note.title}
                          </h3>
                          <p className="text-xs text-ink-muted mt-1.5 line-clamp-3 whitespace-pre-line leading-relaxed">
                            {note.content}
                          </p>
                          <div className="flex items-center justify-between mt-3 pt-2 border-t border-border-soft/60 text-[11px] text-ink-subtle">
                            <span>{author?.display_name ?? 'Partner'}</span>
                            <span>{formatRelativeTime(note.updated_at)}</span>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>

            {/* Right Column: Upcoming Deadlines + Shared Activity */}
            <div className="space-y-6">
              {/* Upcoming Deadlines */}
              <Card>
                <div className="flex items-center gap-2 mb-4">
                  <Clock className="w-4 h-4 text-sage" />
                  <h2 className="font-display text-base font-medium text-ink">
                    Upcoming Deadlines
                  </h2>
                </div>

                {upcomingDeadlines.length === 0 ? (
                  <p className="text-sm text-ink-muted py-4 text-center">
                    You&apos;re all caught up on upcoming deadlines.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {upcomingDeadlines.map((task) => {
                      const assignee = getProfileById(task.assigned_to);
                      return (
                        <li
                          key={task.id}
                          className="p-3 rounded-xl bg-cream border border-border-soft/70 flex items-start justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink leading-snug line-clamp-1">
                              {task.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-ink-muted">
                              <span>{formatShortDate(task.due_date)}</span>
                              <span>•</span>
                              <span className="capitalize">{task.priority}</span>
                            </div>
                          </div>
                          {assignee && (
                            <Avatar
                              name={assignee.display_name}
                              tone={assignee.tone}
                              size="xs"
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>

              {/* Shared Activity Summary */}
              <Card>
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="w-4 h-4 text-blush" />
                  <h2 className="font-display text-base font-medium text-ink">
                    Shared Activity
                  </h2>
                </div>

                {activities.length === 0 ? (
                  <p className="text-sm text-ink-muted py-4 text-center">
                    Activity will appear here as you two add tasks, notes, and
                    bucket list plans.
                  </p>
                ) : (
                  <ul className="space-y-3.5">
                    {activities.slice(0, 5).map((item) => {
                      const actor = getProfileById(item.actor_id);
                      return (
                        <li key={item.id} className="flex items-start gap-2.5">
                          {actor && (
                            <Avatar
                              name={actor.display_name}
                              tone={actor.tone}
                              size="xs"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-ink leading-relaxed">
                              <span className="font-medium">
                                {actor?.display_name ?? 'Partner'}
                              </span>{' '}
                              <span className="text-ink-muted">
                                {item.action}
                              </span>{' '}
                              <span className="font-medium">
                                &ldquo;{item.target}&rdquo;
                              </span>
                            </p>
                            <p className="text-[11px] text-ink-subtle mt-0.5">
                              {formatRelativeTime(item.created_at)}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
