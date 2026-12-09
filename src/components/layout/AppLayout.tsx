import { NavLink, Outlet } from 'react-router-dom';
import {
  Home,
  CheckSquare,
  StickyNote,
  Sparkles,
  Settings,
  Plus,
  Heart,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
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

export function AppLayout() {
  const {
    workspace: authWorkspace,
    profile: authProfile,
    partnerProfile,
    user,
  } = useAuth();
  const {
    workspace: mockWorkspace,
    currentUser: mockUser,
    quickAddOpen,
    setQuickAddOpen,
    toasts,
    dismissToast,
  } = useWorkspace();

  const workspaceName = authWorkspace?.name ?? mockWorkspace.name;
  const myName =
    authProfile?.display_name ??
    user?.email?.split('@')[0] ??
    mockUser.display_name;
  const partnerName = partnerProfile?.display_name ?? null;

  return (
    <div className="min-h-screen bg-cream text-ink flex flex-col md:flex-row">
      {/* Desktop Compact Left Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 lg:w-64 shrink-0 bg-surface border-r border-border-soft sticky top-0 h-screen px-4 py-5 justify-between">
        <div className="space-y-6">
          {/* Brand */}
          <div className="px-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-blush-soft border border-blush-border flex items-center justify-center text-blush">
                <Heart className="w-4 h-4 fill-blush/25" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-base font-semibold text-ink leading-tight truncate">
                  {workspaceName} ♡
                </p>
                <p className="text-[11px] text-ink-subtle truncate">
                  A little space for two
                </p>
              </div>
            </div>
          </div>

          {/* Quick-Add Button */}
          <div className="px-1">
            <Button
              variant="primary"
              size="md"
              className="w-full justify-center"
              onClick={() => setQuickAddOpen(true)}
            >
              <Plus className="w-4 h-4" />
              Quick Add Task
            </Button>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blush-soft text-blush'
                      : 'text-ink-muted hover:text-ink hover:bg-surface-warm'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Couple Footer Pill */}
        <div className="px-2 pt-4 border-t border-border-soft/70">
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-2xl bg-cream border border-border-soft/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex -space-x-2">
                <Avatar name={myName} tone="blush" size="sm" />
                {partnerName && (
                  <Avatar name={partnerName} tone="lavender" size="sm" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink truncate">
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
      <header className="md:hidden sticky top-0 z-30 bg-surface/90 backdrop-blur-md border-b border-border-soft px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blush-soft border border-blush-border flex items-center justify-center text-blush">
            <Heart className="w-3.5 h-3.5 fill-blush/25" />
          </div>
          <span className="font-display text-base font-semibold text-ink truncate max-w-[160px]">
            {workspaceName} ♡
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickAddOpen(true)}
            aria-label="Quick add task"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blush text-white text-xs font-medium hover:bg-blush-hover transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Task
          </button>
          <Avatar name={myName} tone="blush" size="sm" />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 md:pb-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8">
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
                `flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-blush bg-blush-soft/70'
                    : 'text-ink-muted hover:text-ink'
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
