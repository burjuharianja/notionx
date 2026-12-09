import { Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function PageLoadingState({ label = 'Loading your Little Space...' }: { label?: string }) {
  return (
    <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
      <div className="w-10 h-10 rounded-2xl bg-blush-soft text-blush flex items-center justify-center">
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
      <p className="text-sm text-ink-muted">{label}</p>
    </div>
  );
}

export function DataErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="p-4 rounded-2xl bg-danger-soft border border-danger/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-2.5 text-danger text-xs">
        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Couldn&apos;t load latest data</p>
          <p className="mt-0.5 opacity-90">{message}</p>
        </div>
      </div>
      <Button
        variant="secondary"
        size="sm"
        onClick={onRetry}
        className="self-start sm:self-auto shrink-0"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        Retry
      </Button>
    </div>
  );
}
