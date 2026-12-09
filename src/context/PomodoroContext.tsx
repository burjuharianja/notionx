import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useWorkspace } from './WorkspaceContext';

export type PomodoroMode = 'pomodoro' | 'short_break' | 'long_break';

export const POMODORO_MODES: Record<
  PomodoroMode,
  { label: string; shortLabel: string; seconds: number; doneMessage: string }
> = {
  pomodoro: {
    label: 'Pomodoro',
    shortLabel: 'Focus',
    seconds: 25 * 60,
    doneMessage: 'Focus session complete! Time for a little break ♡',
  },
  short_break: {
    label: 'Short Break',
    shortLabel: 'Break',
    seconds: 5 * 60,
    doneMessage: 'Short break finished! Ready when you are ✧',
  },
  long_break: {
    label: 'Long Break',
    shortLabel: 'Break',
    seconds: 15 * 60,
    doneMessage: 'Long break finished! Welcome back ♡',
  },
};

const DEFAULT_DOCUMENT_TITLE =
  'Little Space ♡ — A little space for the two of us';

function playGentleChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const notes = [880, 1108.73, 1318.51]; // Soft A major chime (A5 -> C#6 -> E6)
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.18);

      const startTime = now + idx * 0.18;
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + 1.2);
    });

    window.setTimeout(() => {
      void ctx.close();
    }, 2000);
  } catch {
    // Silently ignore if audio context is blocked by browser autoplay policy
  }
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface PomodoroContextValue {
  mode: PomodoroMode;
  secondsLeft: number;
  isRunning: boolean;
  formattedTime: string;
  completedPomodoros: number;
  selectMode: (nextMode: PomodoroMode) => void;
  toggleRunning: () => void;
  resetTimer: () => void;
}

const PomodoroContext = createContext<PomodoroContextValue | null>(null);

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { showToast } = useWorkspace();

  const [mode, setMode] = useState<PomodoroMode>('pomodoro');
  const [secondsLeft, setSecondsLeft] = useState<number>(
    POMODORO_MODES.pomodoro.seconds
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [completedPomodoros, setCompletedPomodoros] = useState<number>(0);

  const endTimestampRef = useRef<number | null>(null);
  const modeRef = useRef<PomodoroMode>(mode);
  modeRef.current = mode;

  const selectMode = useCallback((nextMode: PomodoroMode) => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(POMODORO_MODES[nextMode].seconds);
  }, []);

  const resetTimer = useCallback(() => {
    endTimestampRef.current = null;
    setIsRunning(false);
    setSecondsLeft(POMODORO_MODES[modeRef.current].seconds);
  }, []);

  const toggleRunning = useCallback(() => {
    setIsRunning((prev) => {
      if (prev) {
        // Pausing
        endTimestampRef.current = null;
        return false;
      }
      // Starting (if at 0, reset to full mode duration first)
      setSecondsLeft((curr) => {
        const nextSecs =
          curr <= 0 ? POMODORO_MODES[modeRef.current].seconds : curr;
        endTimestampRef.current = Date.now() + nextSecs * 1000;
        return nextSecs;
      });
      return true;
    });
  }, []);

  // Wall-clock accurate countdown tick
  useEffect(() => {
    if (!isRunning) return;

    if (!endTimestampRef.current) {
      endTimestampRef.current = Date.now() + secondsLeft * 1000;
    }

    const tick = () => {
      if (!endTimestampRef.current) return;
      const remaining = Math.ceil((endTimestampRef.current - Date.now()) / 1000);

      if (remaining <= 0) {
        endTimestampRef.current = null;
        setIsRunning(false);
        setSecondsLeft(0);
        const finishedMode = modeRef.current;
        if (finishedMode === 'pomodoro') {
          setCompletedPomodoros((c) => c + 1);
        }
        playGentleChime();
        showToast(POMODORO_MODES[finishedMode].doneMessage);
      } else {
        setSecondsLeft(remaining);
      }
    };

    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [isRunning, showToast]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync browser tab title while timer is running
  useEffect(() => {
    if (isRunning) {
      document.title = `${formatCountdown(secondsLeft)} • ${POMODORO_MODES[mode].shortLabel} — Little Space ♡`;
    } else {
      document.title = DEFAULT_DOCUMENT_TITLE;
    }
    return () => {
      document.title = DEFAULT_DOCUMENT_TITLE;
    };
  }, [isRunning, secondsLeft, mode]);

  const value = useMemo<PomodoroContextValue>(
    () => ({
      mode,
      secondsLeft,
      isRunning,
      formattedTime: formatCountdown(secondsLeft),
      completedPomodoros,
      selectMode,
      toggleRunning,
      resetTimer,
    }),
    [
      mode,
      secondsLeft,
      isRunning,
      completedPomodoros,
      selectMode,
      toggleRunning,
      resetTimer,
    ]
  );

  return (
    <PomodoroContext.Provider value={value}>
      {children}
    </PomodoroContext.Provider>
  );
}

export function usePomodoro() {
  const ctx = useContext(PomodoroContext);
  if (!ctx) {
    throw new Error('usePomodoro must be used within PomodoroProvider');
  }
  return ctx;
}
