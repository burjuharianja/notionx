import { Play, Pause, RotateCcw, Sparkles } from 'lucide-react';
import {
  POMODORO_MODES,
  usePomodoro,
  type PomodoroMode,
} from '../../context/PomodoroContext';

const MODE_ORDER: PomodoroMode[] = ['pomodoro', 'short_break', 'long_break'];

export function PomodoroCard() {
  const {
    mode,
    formattedTime,
    isRunning,
    completedPomodoros,
    selectMode,
    toggleRunning,
    resetTimer,
  } = usePomodoro();

  return (
    <div className="rounded-2xl bg-mauve text-white p-5 shadow-[var(--shadow-card)] relative overflow-hidden space-y-4">
      {/* Soft decorative blush glow */}
      <div
        aria-hidden="true"
        className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-sakura/12 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute -left-10 -bottom-10 w-24 h-24 rounded-full bg-white/6 pointer-events-none"
      />

      {/* Header */}
      <div className="relative flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-sakura" />
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-blush-soft">
            Focus Timer
          </h2>
        </div>
        <span className="text-[11px] text-sakura/90 font-medium">
          {completedPomodoros > 0
            ? `${completedPomodoros} done ♡`
            : isRunning
              ? 'Focusing ✧'
              : 'Ready ♡'}
        </span>
      </div>

      {/* Mode Switcher */}
      <div className="relative grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/15 border border-white/10">
        {MODE_ORDER.map((m) => {
          const active = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => selectMode(m)}
              className={`py-1.5 px-1.5 rounded-lg text-[11px] font-medium transition-all cursor-pointer truncate ${
                active
                  ? 'bg-blush-soft text-mauve shadow-xs'
                  : 'text-blush-soft/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {POMODORO_MODES[m].label}
            </button>
          );
        })}
      </div>

      {/* Countdown Display */}
      <div className="relative text-center py-1">
        <p className="font-display text-5xl sm:text-[52px] font-medium tracking-wider leading-none text-white tabular-nums">
          {formattedTime}
        </p>
        <p className="text-[11px] text-sakura/85 mt-2">
          {mode === 'pomodoro'
            ? 'Stay gentle & focused together'
            : mode === 'short_break'
              ? 'Stretch & sip some water'
              : 'Take a cozy long breather'}
        </p>
      </div>

      {/* Controls */}
      <div className="relative flex items-center justify-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={toggleRunning}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-blush-soft text-mauve hover:bg-white text-xs font-semibold tracking-wide transition-colors cursor-pointer shadow-xs min-w-[116px]"
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-mauve" />
              Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-mauve" />
              Start
            </>
          )}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          title="Reset timer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/12 text-white hover:bg-white/20 border border-white/15 text-xs font-medium transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>
    </div>
  );
}
