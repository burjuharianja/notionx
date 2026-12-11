import { useEffect, useState } from 'react';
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
  Repeat,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import { ProgressBar } from '../components/ui/ProgressBar';
import { DataErrorBanner, PageLoadingState } from '../components/ui/LoadingState';
import { PomodoroCard } from '../components/dashboard/PomodoroCard';
import { MilestonesCard } from '../components/dashboard/MilestonesCard';
import { DailyLoveNoteCard } from '../components/dashboard/DailyLoveNoteCard';
import { CoupleHabitsCard } from '../components/dashboard/CoupleHabitsCard';
import {
  compareTasksChronologically,
  formatRelativeTime,
  formatTaskDueLabel,
  getTaskDueSoonLabel,
  getTodayISO,
  isTaskOverdue,
} from '../utils/date';
import type { TaskPriority } from '../types';

const priorityTone: Record<TaskPriority, 'sage' | 'amber' | 'blush'> = {
  low: 'sage',
  medium: 'amber',
  high: 'blush',
};

function getTimeGreeting(date: Date): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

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

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const todayISO = getTodayISO();

  const todaysTasks = tasks
    .filter((t) => t.due_date === todayISO)
    .sort(compareTasksChronologically);
  const upcomingDeadlines = tasks
    .filter((t) => t.status !== 'done' && t.due_date && t.due_date > todayISO)
    .sort(compareTasksChronologically)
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
  const greeting = getTimeGreeting(now);

  const monthLabel = now.toLocaleDateString('en-US', { month: 'short' });
  const dayNumber = String(now.getDate()).padStart(2, '0');
  const weekdayLabel = now.toLocaleDateString('en-US', { weekday: 'long' });
  const hoursStr = String(now.getHours()).padStart(2, '0');
  const minutesStr = String(now.getMinutes()).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* Aesthetic Soft Sakura Top Banner */}
      <section className="rounded-3xl overflow-hidden border border-border-soft bg-surface shadow-[var(--shadow-card)]">
        <div className="relative h-28 sm:h-36 w-full bg-gradient-to-r from-[#FCE6EE] via-[#FDF0F4] to-[#F4E8F8] overflow-hidden">
          {/* Delicate Sakura & Ribbon SVG Illustration */}
          <svg
            viewBox="0 0 900 180"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full"
          >
            <circle cx="140" cy="40" r="90" fill="#FFFFFF" fillOpacity="0.45" />
            <circle cx="760" cy="30" r="110" fill="#F7D6E0" fillOpacity="0.45" />
            <circle cx="480" cy="150" r="100" fill="#EFE6F7" fillOpacity="0.55" />

            <path
              d="M910 28 C820 42, 760 72, 685 88 C650 96, 615 92, 585 104"
              stroke="#C996A6"
              strokeWidth="2.2"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M780 56 C760 36, 742 26, 720 18"
              stroke="#C996A6"
              strokeWidth="1.6"
              fill="none"
              strokeLinecap="round"
            />

            {[
              { x: 745, y: 66, s: 1.05 },
              { x: 695, y: 84, s: 0.9 },
              { x: 825, y: 46, s: 1.1 },
              { x: 722, y: 24, s: 0.78 },
              { x: 625, y: 98, s: 0.72 },
            ].map((b, idx) => (
              <g key={idx} transform={`translate(${b.x}, ${b.y}) scale(${b.s})`}>
                <ellipse cx="0" cy="-10" rx="6" ry="9" fill="#FFFFFF" fillOpacity="0.92" />
                <ellipse cx="9.5" cy="-3" rx="6" ry="9" transform="rotate(72 9.5 -3)" fill="#FBECEF" />
                <ellipse cx="6" cy="8.5" rx="6" ry="9" transform="rotate(144 6 8.5)" fill="#F7D6E0" />
                <ellipse cx="-6" cy="8.5" rx="6" ry="9" transform="rotate(216 -6 8.5)" fill="#FFFFFF" fillOpacity="0.92" />
                <ellipse cx="-9.5" cy="-3" rx="6" ry="9" transform="rotate(288 -9.5 -3)" fill="#FBECEF" />
                <circle cx="0" cy="0" r="3" fill="#C06C84" fillOpacity="0.65" />
              </g>
            ))}

            <ellipse cx="120" cy="108" rx="6" ry="3.5" transform="rotate(-24 120 108)" fill="#F4C2D2" fillOpacity="0.8" />
            <ellipse cx="265" cy="54" rx="5" ry="3" transform="rotate(18 265 54)" fill="#FFFFFF" fillOpacity="0.85" />
            <ellipse cx="420" cy="76" rx="5.5" ry="3" transform="rotate(-12 420 76)" fill="#F4C2D2" fillOpacity="0.7" />
            <ellipse cx="535" cy="44" rx="4.5" ry="2.6" transform="rotate(30 535 44)" fill="#E3C9EC" fillOpacity="0.8" />
            <ellipse cx="645" cy="142" rx="5" ry="3" transform="rotate(-35 645 142)" fill="#F4C2D2" fillOpacity="0.7" />
          </svg>

          <div className="relative h-full flex items-end justify-between px-5 sm:px-6 pb-4">
            <div className="bg-surface/85 backdrop-blur-sm border border-border-soft rounded-2xl px-4 py-2 shadow-xs">
              <p className="font-display text-lg sm:text-2xl font-medium text-ink leading-snug">
                {greeting},{' '}
                <span className="italic font-normal text-blush">you two!</span>{' '}
                ♡
              </p>
              <p className="text-xs text-ink-muted mt-0.5">
                {partner
                  ? `Welcome back, ${myName} & ${partner.display_name}.`
                  : `Welcome back, ${myName}. Invite your partner in Settings anytime.`}
              </p>
            </div>

            <Button
              variant="primary"
              size="md"
              onClick={() => setQuickAddOpen(true)}
              className="hidden sm:inline-flex shadow-[0_4px_12px_rgba(192,108,132,0.28)]"
            >
              <Plus className="w-4 h-4" />
              Quick Add Task
            </Button>
          </div>
        </div>

        {/* Coquette Tagline Strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-surface border-t border-border-soft/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-muted">
          <span className="tracking-wide flex items-center gap-2">
            <span className="text-blush">♡</span>
            <span>a little space for the two of us</span>
            <span className="text-blush hidden sm:inline">✧</span>
            <span className="hidden sm:inline">
              sweet plans &amp; gentle routines
            </span>
            <span className="text-blush">⋆</span>
          </span>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blush-soft border border-blush-border text-[11px] font-mono font-medium text-mauve">
              {hoursStr}:{minutesStr}
            </span>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setQuickAddOpen(true)}
              className="sm:hidden"
            >
              <Plus className="w-3.5 h-3.5" />
              Quick Add
            </Button>
          </div>
        </div>
      </section>

      {dataError && (
        <DataErrorBanner message={dataError} onRetry={() => void refreshData()} />
      )}

      {loadingData ? (
        <PageLoadingState label="Loading your shared space..." />
      ) : (
        <>
          {/* Notion Aesthetic Top Row: Deep Mauve Date Card + Twin Milestones + Progress */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Solid Deep Berry Mauve Date Card */}
            <div className="lg:col-span-3 rounded-2xl bg-mauve text-white p-5 shadow-[var(--shadow-card)] flex flex-col justify-between min-h-[144px] relative overflow-hidden">
              <div
                aria-hidden="true"
                className="absolute -right-5 -top-5 w-20 h-20 rounded-full bg-white/8"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sakura">
                  {monthLabel}
                </span>
                <span className="text-[11px] font-mono text-sakura/90">
                  {hoursStr}:{minutesStr}
                </span>
              </div>
              <div className="my-1">
                <p className="font-display text-4xl sm:text-5xl font-medium leading-none tracking-tight">
                  {dayNumber}
                </p>
              </div>
              <p className="text-xs font-medium text-blush-soft/90 truncate">
                {weekdayLabel}
              </p>
            </div>

            {/* Twin Cards: Days Together & Special Date Countdown */}
            <div className="lg:col-span-5">
              <MilestonesCard />
            </div>

            {/* Shared Task Progress & Bucket List Summary */}
            <Card className="lg:col-span-4 flex flex-col justify-between gap-4">
              <div>
                <div className="notion-header !mb-3">
                  <span className="notion-header-title">Task Progress</span>
                  <Badge tone="sage">
                    {tasks.filter((t) => t.status === 'in_progress').length} active
                  </Badge>
                </div>
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <span className="font-display text-2xl font-medium text-ink">
                    {completionPct}%
                  </span>
                  <span className="text-xs text-ink-muted">
                    {completedCount} of {totalTasks} tasks done
                  </span>
                </div>
                <ProgressBar value={completionPct} tone="blush" />
              </div>

              <div className="pt-2.5 border-t border-border-soft/70 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-ink-muted">
                  <Sparkles className="w-3.5 h-3.5 text-blush" />
                  <span>
                    Bucket List:{' '}
                    <strong className="text-ink font-semibold">
                      {bucketCompleted}/{bucketList.length}
                    </strong>
                  </span>
                </span>
                <Link
                  to="/bucket-list"
                  className="inline-flex items-center gap-1 font-medium text-mauve hover:text-blush transition-colors"
                >
                  Open <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </Card>
          </section>

          {/* Main Two-Column Grid */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Today's Tasks + Couple Habit Tracker + Recent Notes */}
            <div className="lg:col-span-2 space-y-6">
              {/* Today's Tasks */}
              <Card>
                <div className="notion-header">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-blush" />
                    <h2 className="notion-header-title">Today&apos;s Tasks</h2>
                    <Badge tone="blush">{todaysTasks.length}</Badge>
                  </div>
                  <Link
                    to="/tasks"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-mauve transition-colors"
                  >
                    View all <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {todaysTasks.length === 0 ? (
                  <div className="py-8 text-center">
                    <p className="font-display italic text-base text-ink-muted">
                      Nothing scheduled for today yet ♡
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
                                ? 'bg-blush border-blush text-white'
                                : 'border-border-soft bg-cream hover:border-blush'
                            }`}
                          >
                            {isDone && (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p
                                className={`text-sm font-medium leading-snug ${
                                  isDone
                                    ? 'line-through text-ink-subtle'
                                    : 'text-ink'
                                }`}
                              >
                                {task.title}
                              </p>
                              {overdue && <Badge tone="danger">Terlewat</Badge>}
                              {dueSoon && <Badge tone="amber">{dueSoon}</Badge>}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-ink-subtle">
                              {task.due_time && (
                                <span
                                  className={
                                    overdue
                                      ? 'text-danger font-medium'
                                      : 'text-mauve font-medium'
                                  }
                                >
                                  {task.due_time}
                                </span>
                              )}
                              {subtaskTotal > 0 && (
                                <span className="px-1.5 py-0.2 rounded-full bg-cream border border-border-soft text-[10px] font-medium text-mauve">
                                  ✓ {subtaskDone}/{subtaskTotal}
                                </span>
                              )}
                              {task.repeat_rule !== 'none' && (
                                <span
                                  title={`Berulang ${task.repeat_rule === 'daily' ? 'harian' : 'mingguan'}`}
                                  className="inline-flex items-center gap-0.5 text-lavender"
                                >
                                  <Repeat className="w-3 h-3" />
                                </span>
                              )}
                              {task.description && (
                                <span className="line-clamp-1 text-ink-muted">
                                  {task.description}
                                </span>
                              )}
                            </div>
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

              {/* Couple Daily Habits / Ritual Bareng */}
              <CoupleHabitsCard />

              {/* Recently Added Notes */}
              <Card>
                <div className="notion-header">
                  <div className="flex items-center gap-2">
                    <StickyNote className="w-3.5 h-3.5 text-lavender" />
                    <h2 className="notion-header-title">
                      Recently Added Notes
                    </h2>
                  </div>
                  <Link
                    to="/notes"
                    className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-mauve transition-colors"
                  >
                    All notes <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {recentNotes.length === 0 ? (
                  <p className="font-display italic text-sm text-ink-muted py-6 text-center">
                    No notes yet. Save little ideas and memories together ♡
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {recentNotes.map((note, idx) => {
                      const author = getProfileById(note.created_by);
                      const stickyBg =
                        idx % 3 === 0
                          ? 'bg-[#FFF5F8] border-[#F4D9E2]'
                          : idx % 3 === 1
                            ? 'bg-[#FFFBF4] border-[#F3E5D5]'
                            : 'bg-[#F8F3FC] border-[#E5D7F2]';
                      return (
                        <Link
                          key={note.id}
                          to="/notes"
                          className={`group block p-3.5 rounded-2xl border transition-all hover:shadow-[var(--shadow-card-hover)] ${stickyBg}`}
                        >
                          <h3 className="font-display text-sm font-medium text-ink group-hover:text-mauve transition-colors line-clamp-1">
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

            {/* Right Column: Pinned Love Note + Focus Timer + Upcoming Deadlines + Shared Activity */}
            <div className="space-y-6">
              {/* Pinned Daily Love Note */}
              <DailyLoveNoteCard />

              {/* Deep Berry Mauve Pomodoro Focus Timer */}
              <PomodoroCard />

              {/* Upcoming Deadlines */}
              <Card>
                <div className="notion-header">
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-sage" />
                    <h2 className="notion-header-title">Upcoming Deadlines</h2>
                  </div>
                </div>

                {upcomingDeadlines.length === 0 ? (
                  <p className="font-display italic text-sm text-ink-muted py-4 text-center">
                    All caught up on upcoming deadlines ✧
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {upcomingDeadlines.map((task) => {
                      const assignee = getProfileById(task.assigned_to);
                      const subtaskTotal = task.subtasks.length;
                      const subtaskDone = task.subtasks.filter(
                        (s) => s.is_completed
                      ).length;
                      return (
                        <li
                          key={task.id}
                          className="p-3 rounded-2xl bg-cream border border-border-soft/80 flex items-start justify-between gap-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink leading-snug line-clamp-1">
                              {task.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1 text-xs text-ink-muted">
                              <span>
                                {formatTaskDueLabel(
                                  task.due_date,
                                  task.due_time
                                )}
                              </span>
                              <span>•</span>
                              <span className="capitalize">
                                {task.priority}
                              </span>
                              {subtaskTotal > 0 && (
                                <span className="text-[10px] font-medium text-mauve">
                                  • ✓ {subtaskDone}/{subtaskTotal}
                                </span>
                              )}
                              {task.repeat_rule !== 'none' && (
                                <Repeat
                                  className="w-3 h-3 text-lavender"
                                  aria-label="Tugas berulang"
                                />
                              )}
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
                <div className="notion-header">
                  <div className="flex items-center gap-2">
                    <Activity className="w-3.5 h-3.5 text-blush" />
                    <h2 className="notion-header-title">Shared Activity</h2>
                  </div>
                </div>

                {activities.length === 0 ? (
                  <p className="font-display italic text-sm text-ink-muted py-4 text-center">
                    Activity will appear here as you two add plans together ♡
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
                              <span className="font-semibold text-mauve">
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
