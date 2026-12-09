import { NavLink, Outlet, Link } from 'react-router-dom';
import {
  Home,
  CheckSquare,
  StickyNote,
  Sparkles,
  Settings,
  Plus,
  Heart,
  Timer,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { usePomodoro } from '../../context/PomodoroContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { ToastContainer } from '../ui/ToastContainer';
import { TaskFormModal } from '../tasks/TaskFormModal';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, end: false },
  { to: '/notes', label: 'Notes', icon: StickyNote, end: false },
  { to: '/bucket-list', label: 'Bucket List', icon: Sparkles, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
];

const DAILY_QUOTES = [
  '“The little things we do together become the sweetest memories.”',
  '“Every ordinary day feels a little softer with you.”',
  '“Small plans, slow mornings, and a quiet space for two.”',
  '“Collect moments, keep little promises, grow gently together.”',
];

function renderBrandTitle(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    const first = parts.slice(0, -1).join(' ');
    const last = parts[parts.length - 1];
    return (
      <>
        {first}{' '}
        <span className="italic font-normal text-blush">{last}</span> ♡
      </>
    );
  }
  return (
    <>
      <span className="italic font-normal text-blush">{name}</span> ♡
    </>
  );
}

export function AppLayout() {
  const {
    workspace,
    currentUser,
    partner,
    quickAddOpen,
    setQuickAddOpen,
    toasts,
    dismissToast,
  } = useWorkspace();
  const { isRunning, formattedTime } = usePomodoro();

  const workspaceName = workspace?.name ?? 'Little Space';
  const myName = currentUser?.display_name ?? 'You';
  const partnerName = partner?.display_name ?? null;
  const quoteOfTheDay =
    DAILY_QUOTES[new Date().getDate() % DAILY_QUOTES.length];

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col md:flex-row overflow-x-clip">
      {/* Desktop Compact Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-64 lg:w-68 shrink-0 bg-surface border-r border-border-soft sticky top-0 h-screen px-4 py-5 justify-between">
        <div className="space-y-5 overflow-y-auto pr-0.5">
          {/* Brand */}
          <div className="px-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-blush-soft border border-blush-border flex items-center justify-center text-mauve shrink-0">
                <Heart className="w-4 h-4 fill-sakura text-blush" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-medium text-ink leading-tight truncate">
                  {renderBrandTitle(workspaceName)}
                </p>
                <p className="text-[11px] text-ink-subtle tracking-wide truncate">
                  ✧ a little space for two
                </p>
              </div>
            </div>
          </div>

          {/* Quick-Add Button */}
          <div className="px-1">
            <Button
              variant="primary"
              size="md"
              className="w-full justify-center shadow-[0_3px_10px_rgba(192,108,132,0.22)]"
              onClick={() => setQuickAddOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Quick Add Task
            </Button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Main navigation">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-subtle">
              Menu
            </p>
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `group flex items-center justify-between gap-3 px-3 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blush-soft text-mauve border border-blush-border/90 shadow-[0_1px_4px_rgba(192,108,132,0.08)]'
                      : 'text-ink-muted border border-transparent hover:text-ink hover:bg-surface-warm'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive
                            ? 'text-mauve'
                            : 'text-ink-subtle group-hover:text-blush'
                        }`}
                      />
                      <span className="truncate">{label}</span>
                    </span>
                    {isActive && (
                      <span
                        className="text-[11px] text-blush select-none"
                        aria-hidden="true"
                      >
                        ✧
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* Active Focus Timer Pill (visible across all pages while running) */}
          {isRunning && (
            <div className="px-1">
              <Link
                to="/"
                className="flex items-center justify-between px-3 py-2 rounded-2xl bg-mauve text-white text-xs font-medium shadow-xs hover:bg-mauve-hover transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 text-sakura">
                  <Timer className="w-3.5 h-3.5" />
                  <span>Focus Timer</span>
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {formattedTime}
                </span>
              </Link>
            </div>
          )}

          {/* Daily Love / Motivation Quote Box */}
          <div className="px-1 pt-1">
            <div className="p-3.5 rounded-2xl bg-cream border border-border-soft space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-[0.15em] text-blush">
                <span>Daily Note</span>
                <span aria-hidden="true">♡</span>
              </div>
              <p className="font-display italic text-[13px] text-mauve leading-relaxed">
                {quoteOfTheDay}
              </p>
            </div>
          </div>
        </div>

        {/* Couple Footer Pill */}
        <div className="px-1 pt-4 border-t border-border-soft/80">
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-cream border border-border-soft">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex -space-x-2">
                <Avatar name={myName} tone="blush" size="sm" />
                {partnerName && (
                  <Avatar name={partnerName} tone="lavender" size="sm" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink truncate">
                  {partnerName ? `${myName} & ${partnerName}` : myName}
                </p>
                <p className="text-[11px] text-ink-subtle truncate">
                  {partnerName
                    ? `Signed in as ${myName}`
                    : 'Waiting for partner...'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 bg-surface/92 backdrop-blur-md border-b border-border-soft px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-blush-soft border border-blush-border flex items-center justify-center text-blush shrink-0">
            <Heart className="w-3.5 h-3.5 fill-sakura text-blush" />
          </div>
          <span className="font-display text-base font-medium text-ink truncate max-w-[165px]">
            {renderBrandTitle(workspaceName)}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isRunning && (
            <Link
              to="/"
              aria-label="Active focus timer"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-mauve text-white text-[11px] font-mono font-semibold tabular-nums"
            >
              <Timer className="w-3 h-3 text-sakura" />
              {formattedTime}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="Quick add task"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blush text-white text-xs font-medium hover:bg-blush-hover transition-colors cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            Task
          </button>
          <Avatar name={myName} tone="blush" size="sm" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-border-soft px-2 pt-1.5 pb-safe"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-mauve bg-blush-soft border border-blush-border/80'
                    : 'text-ink-muted border border-transparent hover:text-ink'
                }`
              }
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">
                {label === 'Bucket List' ? 'Bucket' : label}
              </span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Global Quick-Add Task Modal */}
      <TaskFormModal
        open={quickAddOpen}
        onClose={() => setQuickAddOpen(false)}
      />

      {/* Global Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
