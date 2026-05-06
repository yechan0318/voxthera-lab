import { AlertCircle } from "lucide-react";

interface ErrorStateProps {
  code?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ code, message, onRetry }: ErrorStateProps) {
  return (
    <div className="empty-state">
      <AlertCircle className="empty-state-icon text-destructive" />
      {code && <div className="text-xs text-muted-foreground font-mono">{code}</div>}
      <h3 className="empty-state-title">오류가 발생했습니다</h3>
      <p className="empty-state-description">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 px-4 py-2 text-sm font-semibold rounded border border-border hover:bg-secondary/20 transition-colors"
        >
          다시 시도
        </button>
      )}
    </div>
  );
}
