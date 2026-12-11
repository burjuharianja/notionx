export function toISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return toISODate(d);
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function addDaysToISO(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return getOffsetDate(days);
  }
  parsed.setDate(parsed.getDate() + days);
  return toISODate(parsed);
}

export function formatLongDate(date: Date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(isoDate: string | null): string {
  if (!isoDate) return 'No due date';
  const today = getTodayISO();
  const tomorrow = getOffsetDate(1);
  const yesterday = getOffsetDate(-1);

  if (isoDate === today) return 'Hari Ini';
  if (isoDate === tomorrow) return 'Besok';
  if (isoDate === yesterday) return 'Kemarin';

  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTaskDueLabel(
  dueDate: string | null,
  dueTime: string | null
): string {
  if (!dueDate) return 'Tanpa deadline';
  const datePart = formatShortDate(dueDate);
  return dueTime ? `${datePart} • ${dueTime}` : datePart;
}

export function formatDateTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoTimestamp: string): string {
  const now = Date.now();
  const then = new Date(isoTimestamp).getTime();
  const diffMins = Math.max(0, Math.floor((now - then) / 60000));

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatDateTime(isoTimestamp);
}

export function isOverdue(isoDate: string | null): boolean {
  if (!isoDate) return false;
  return isoDate < getTodayISO();
}

/**
 * Checks whether an incomplete task's deadline (date + optional HH:mm time,
 * or end-of-day 23:59:59 when time is empty) is already in the past.
 */
export function isTaskOverdue(
  dueDate: string | null,
  dueTime: string | null,
  isDone: boolean
): boolean {
  if (isDone || !dueDate) return false;
  const deadline = dueTime
    ? new Date(`${dueDate}T${dueTime}:00`)
    : new Date(`${dueDate}T23:59:59.999`);
  if (Number.isNaN(deadline.getTime())) return false;
  return deadline.getTime() < Date.now();
}

/**
 * Returns a gentle "Segera" / remaining-hours label if the task is due today
 * and not yet overdue or completed.
 */
export function getTaskDueSoonLabel(
  dueDate: string | null,
  dueTime: string | null,
  isDone: boolean
): string | null {
  if (isDone || !dueDate) return null;
  if (dueDate !== getTodayISO()) return null;
  if (isTaskOverdue(dueDate, dueTime, isDone)) return null;

  if (!dueTime) {
    return 'Segera';
  }

  const deadline = new Date(`${dueDate}T${dueTime}:00`);
  if (Number.isNaN(deadline.getTime())) return 'Segera';
  const diffMins = Math.max(1, Math.round((deadline.getTime() - Date.now()) / 60000));
  if (diffMins < 60) {
    return `Segera • ${diffMins}m`;
  }
  const diffHours = Math.floor(diffMins / 60);
  return `Segera • ${diffHours}j lagi`;
}

/**
 * Chronological task comparator:
 * 1. Tasks with due_date before tasks without due_date.
 * 2. Earlier due_date first.
 * 3. On the same due_date, tasks WITH due_time come BEFORE tasks without due_time.
 * 4. Tie-breaker: newer created_at first.
 */
export function compareTasksChronologically(
  a: { due_date: string | null; due_time: string | null; created_at: string },
  b: { due_date: string | null; due_time: string | null; created_at: string }
): number {
  const dateA = a.due_date ?? '9999-12-31';
  const dateB = b.due_date ?? '9999-12-31';
  if (dateA !== dateB) {
    return dateA.localeCompare(dateB);
  }

  const timeA = a.due_time ? a.due_time : '99:99';
  const timeB = b.due_time ? b.due_time : '99:99';
  if (timeA !== timeB) {
    return timeA.localeCompare(timeB);
  }

  return b.created_at.localeCompare(a.created_at);
}
