import { Link } from 'react-router-dom';
import { Heart, Sparkles, ArrowUpRight } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { getTodayISO } from '../../utils/date';

function diffCalendarDays(fromISO: string, toISO: string): number {
  const from = new Date(`${fromISO}T00:00:00`).getTime();
  const to = new Date(`${toISO}T00:00:00`).getTime();
  if (Number.isNaN(from) || Number.isNaN(to)) return 0;
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

function formatReadableDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function MilestonesCard() {
  const { workspace } = useWorkspace();
  const todayISO = getTodayISO();

  const anniversaryDate = workspace?.anniversary_date ?? null;
  const eventTitle = workspace?.special_event_title?.trim() || '';
  const eventDate = workspace?.special_event_date ?? null;

  const daysTogether = anniversaryDate
    ? Math.max(1, diffCalendarDays(anniversaryDate, todayISO) + 1)
    : null;

  const countdownDays = eventDate ? diffCalendarDays(todayISO, eventDate) : null;

  return (
    <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3 h-full">
      {/* Card 1: Days Together */}
      <div className="rounded-2xl bg-gradient-to-br from-[#FBECEF] via-[#FFF6F8] to-[#FFFFFF] border border-blush-border p-4 shadow-[var(--shadow-card)] flex flex-col justify-between min-h-[144px] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-sakura/35 pointer-events-none"
        />

        <div className="flex items-center justify-between gap-2 relative">
          <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-mauve">
            Days Together
          </span>
          <Heart className="w-3.5 h-3.5 text-blush fill-sakura shrink-0" />
        </div>

        {daysTogether !== null && anniversaryDate ? (
          <div className="relative my-1.5">
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-3xl sm:text-4xl font-medium text-mauve leading-none tabular-nums">
                {daysTogether.toLocaleString('id-ID')}
              </span>
              <span className="text-xs font-medium text-blush">hari</span>
            </div>
            <p className="text-[11px] text-ink-muted mt-1.5 truncate">
              Sejak {formatReadableDate(anniversaryDate)} ♡
            </p>
          </div>
        ) : (
          <div className="relative my-1.5 space-y-1.5">
            <p className="font-display italic text-sm text-mauve leading-snug">
              Belum diatur ♡
            </p>
            <Link
              to="/settings#milestones"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blush hover:text-mauve transition-colors"
            >
              Atur tanggal jadian
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        )}

        <div className="relative flex items-center justify-between text-[10px] text-ink-subtle pt-1">
          <span>✧ bersama setiap hari</span>
          {anniversaryDate && (
            <Link
              to="/settings#milestones"
              className="text-blush hover:underline"
            >
              Edit
            </Link>
          )}
        </div>
      </div>

      {/* Card 2: Special Date Countdown */}
      <div className="rounded-2xl bg-gradient-to-br from-[#F7E8F3] via-[#FDF5FA] to-[#FFFFFF] border border-blush-border p-4 shadow-[var(--shadow-card)] flex flex-col justify-between min-h-[144px] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -right-4 -bottom-4 w-16 h-16 rounded-full bg-lavender-soft/80 pointer-events-none"
        />

        <div className="flex items-center justify-between gap-2 relative">
          <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-mauve">
            Countdown
          </span>
          <Sparkles className="w-3.5 h-3.5 text-lavender shrink-0" />
        </div>

        {eventDate && countdownDays !== null ? (
          <div className="relative my-1.5">
            {countdownDays === 0 ? (
              <p className="font-display italic text-2xl sm:text-3xl font-medium text-blush leading-tight">
                Hari ini! ♡
              </p>
            ) : countdownDays > 0 ? (
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl sm:text-4xl font-medium text-mauve leading-none tabular-nums">
                  H-{countdownDays}
                </span>
                <span className="text-xs font-medium text-blush">
                  hari lagi
                </span>
              </div>
            ) : (
              <p className="font-display italic text-lg font-medium text-ink-muted leading-tight">
                Lewat {Math.abs(countdownDays)} hari
              </p>
            )}
            <p className="text-xs font-medium text-ink mt-1.5 truncate">
              {eventTitle || 'Momen Spesial'}
            </p>
          </div>
        ) : (
          <div className="relative my-1.5 space-y-1.5">
            <p className="font-display italic text-sm text-mauve leading-snug">
              Belum ada countdown
            </p>
            <Link
              to="/settings#milestones"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blush hover:text-mauve transition-colors"
            >
              Tambah momen spesial
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        )}

        <div className="relative flex items-center justify-between text-[10px] text-ink-subtle pt-1">
          <span className="truncate">
            {eventDate ? formatReadableDate(eventDate) : '⋆ nantikan bareng'}
          </span>
          {eventDate && (
            <Link
              to="/settings#milestones"
              className="text-blush hover:underline shrink-0 ml-1"
            >
              Edit
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
