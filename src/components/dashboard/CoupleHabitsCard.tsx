import { useState, type FormEvent } from 'react';
import { Heart, Plus, Trash2, Sparkles, Loader2, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Card } from '../ui/Card';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { getTodayISO } from '../../utils/date';
import type { Habit } from '../../types';

const HABIT_ICONS = ['♡', '💧', '🏃‍♀️', '📚', '🌙', '✨', '🍵', '🧘‍♀️'];

const PRESET_HABITS = [
  { title: 'Minum 2L Air', icon: '💧' },
  { title: 'Workout 20 Menit', icon: '🏃‍♀️' },
  { title: 'Fokus 1 Jam', icon: '📚' },
  { title: 'Tidur Tepat Waktu', icon: '🌙' },
];

export function CoupleHabitsCard() {
  const {
    currentUser,
    partner,
    habits,
    todayHabitLogs,
    addHabit,
    deleteHabit,
    toggleMyHabitToday,
  } = useWorkspace();

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('♡');
  const [saving, setSaving] = useState(false);
  const [deletingHabit, setDeletingHabit] = useState<Habit | null>(null);

  const todayISO = getTodayISO();

  const isDoneByUser = (habitId: string, userId?: string) => {
    if (!userId) return false;
    return todayHabitLogs.some(
      (l) =>
        l.habit_id === habitId &&
        l.user_id === userId &&
        l.log_date === todayISO
    );
  };

  const myDoneCount = habits.filter((h) =>
    isDoneByUser(h.id, currentUser?.id)
  ).length;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const ok = await addHabit(title.trim(), icon);
    setSaving(false);
    if (ok) {
      setTitle('');
      setIcon('♡');
      setAdding(false);
    }
  };

  const handleQuickPreset = async (preset: { title: string; icon: string }) => {
    setSaving(true);
    await addHabit(preset.title, preset.icon);
    setSaving(false);
  };

  const myLabel = currentUser?.display_name?.split(' ')[0] || 'Kamu';
  const partnerLabel = partner?.display_name?.split(' ')[0] || 'Pasangan';

  return (
    <Card>
      <div className="notion-header">
        <div className="flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-blush" />
          <h2 className="notion-header-title">Daily Habits • Ritual Bareng</h2>
          {habits.length > 0 && (
            <Badge tone="blush">
              {myDoneCount}/{habits.length}
            </Badge>
          )}
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-blush-soft border border-blush-border text-[11px] font-medium text-mauve hover:bg-sakura/60 transition-colors cursor-pointer"
        >
          {adding ? (
            <>
              <X className="w-3 h-3" />
              Tutup
            </>
          ) : (
            <>
              <Plus className="w-3 h-3" />
              Habit
            </>
          )}
        </button>
      </div>

      {/* Add Habit Inline Form */}
      {adding && (
        <form
          onSubmit={handleAdd}
          className="mb-4 p-3.5 rounded-2xl bg-cream border border-border-soft space-y-3"
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {HABIT_ICONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => setIcon(emoji)}
                className={`w-7 h-7 rounded-lg text-sm flex items-center justify-center border transition-colors cursor-pointer ${
                  icon === emoji
                    ? 'bg-blush-soft border-blush text-mauve'
                    : 'bg-surface border-border-soft hover:border-blush-border'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={title}
              maxLength={60}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
              placeholder="Contoh: Minum 2L Air, Workout, Tidur Sebelum 23:00"
              className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-xl bg-surface border border-border-soft text-ink placeholder:text-ink-subtle focus:outline-none focus:border-blush"
              autoFocus
            />
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={saving || !title.trim()}
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              Tambah
            </Button>
          </div>
          {habits.length >= 6 && (
            <p className="text-[11px] text-ink-subtle">
              Tip: 4–6 ritual harian sudah paling ideal agar tetap ringan &amp;
              konsisten ♡
            </p>
          )}
        </form>
      )}

      {habits.length === 0 ? (
        <div className="py-5 text-center space-y-3">
          <p className="font-display italic text-sm text-ink-muted">
            Belum ada ritual harian bareng hari ini ♡
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {PRESET_HABITS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                disabled={saving}
                onClick={() => void handleQuickPreset(preset)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream border border-border-soft text-xs text-ink-muted hover:text-mauve hover:border-blush-border transition-colors cursor-pointer disabled:opacity-50"
              >
                <span>{preset.icon}</span>
                <span>+ {preset.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {/* Column legend */}
          <div className="flex items-center justify-between px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-subtle">
            <span>Ritual Hari Ini</span>
            <div className="flex items-center gap-3 sm:gap-5 pr-6">
              <span className="w-12 text-center truncate text-blush">
                {myLabel}
              </span>
              <span className="w-14 text-center truncate text-lavender">
                {partnerLabel}
              </span>
            </div>
          </div>

          <ul className="divide-y divide-border-soft/70">
            {habits.map((habit) => {
              const myDone = isDoneByUser(habit.id, currentUser?.id);
              const partnerDone = isDoneByUser(habit.id, partner?.id);

              return (
                <li
                  key={habit.id}
                  className="py-2.5 px-2 first:pt-1 last:pb-0 flex items-center justify-between gap-2 group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <span className="w-7 h-7 rounded-xl bg-cream border border-border-soft flex items-center justify-center text-sm shrink-0">
                      {habit.icon || '♡'}
                    </span>
                    <span
                      className={`text-sm font-medium truncate ${
                        myDone && partnerDone ? 'text-mauve' : 'text-ink'
                      }`}
                    >
                      {habit.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 sm:gap-5 shrink-0">
                    {/* My Interactive Heart Toggle */}
                    <div className="w-12 flex justify-center">
                      <button
                        type="button"
                        onClick={() => void toggleMyHabitToday(habit.id)}
                        aria-label={
                          myDone
                            ? `Batalkan ${habit.title} hari ini`
                            : `Tandai ${habit.title} selesai hari ini`
                        }
                        title={myDone ? 'Selesai hari ini ♡' : 'Klik untuk tandai selesai'}
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
                          myDone
                            ? 'bg-blush border-blush text-white shadow-[0_2px_8px_rgba(192,108,132,0.3)]'
                            : 'bg-cream border-border-soft text-blush/45 hover:border-blush hover:text-blush'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            myDone ? 'fill-white' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {/* Partner Read-only Realtime Heart Indicator */}
                    <div className="w-14 flex justify-center">
                      <span
                        title={
                          partner
                            ? partnerDone
                              ? `${partner.display_name} sudah selesai hari ini ♡`
                              : `${partner.display_name} belum mencentang hari ini`
                            : 'Menunggu pasangan bergabung'
                        }
                        className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                          partnerDone
                            ? 'bg-lavender-soft border-lavender text-lavender'
                            : 'bg-cream/60 border-dashed border-border-soft text-ink-subtle/40'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            partnerDone ? 'fill-lavender text-lavender' : ''
                          }`}
                        />
                      </span>
                    </div>

                    {/* Delete Habit Button */}
                    <button
                      type="button"
                      onClick={() => setDeletingHabit(habit)}
                      aria-label={`Hapus habit ${habit.title}`}
                      className="p-1 rounded-lg text-ink-subtle/70 hover:text-danger hover:bg-danger-soft transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingHabit)}
        onClose={() => setDeletingHabit(null)}
        onConfirm={() => {
          if (deletingHabit) void deleteHabit(deletingHabit.id);
        }}
        title="Hapus ritual harian ini?"
        message={`"${deletingHabit?.title ?? ''}" akan dihapus dari daftar kebiasaan harian kalian berdua.`}
        confirmLabel="Hapus Habit"
      />
    </Card>
  );
}
