import { AlertCircle, Lightbulb } from "lucide-react";
import { DraftBadge } from "./DraftBadge";

type TaskType = "guardian-rewrite" | "structure-guide" | "risk-check" | "session-summary";

interface AIResultDisplayProps {
  taskType: TaskType;
  outputText: string;
  warnings?: string[];
  status?: "draft" | "approved";
  onAccept?: () => void;
  onReject?: () => void;
}

const taskTypeLabels: Record<TaskType, string> = {
  "guardian-rewrite": "보호자 재작성",
  "structure-guide": "가이드 구조화",
  "risk-check": "위험 요소 검토",
  "session-summary": "세션 요약",
};

export function AIResultDisplay({
  taskType,
  outputText,
  warnings = [],
  status = "draft",
  onAccept,
  onReject,
}: AIResultDisplayProps) {
  return (
    <div className="card-editorial space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h4 className="h4">{taskTypeLabels[taskType]}</h4>
            {status === "draft" && <DraftBadge size="sm" />}
          </div>
          <p className="text-sm text-muted-foreground">
            AI 보조로 생성된 초안입니다. 검토 후 수정하거나 승인하세요.
          </p>
        </div>
        <Lightbulb className="w-5 h-5 text-accent flex-shrink-0" />
      </div>

      {/* Warnings */}
      {warnings.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded p-4">
          <div className="flex gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm font-semibold text-orange-900">주의 사항</p>
          </div>
          <ul className="space-y-1 ml-6">
            {warnings.map((warning, index) => (
              <li key={index} className="text-sm text-orange-800 list-disc">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Content */}
      <div className="bg-secondary/10 rounded p-4">
        <div className="text-sm leading-relaxed whitespace-pre-wrap">{outputText}</div>
      </div>

      {/* Actions */}
      {(onAccept || onReject) && (
        <div className="flex gap-3 pt-4 border-t border-border">
          {onReject && (
            <button
              onClick={onReject}
              className="flex-1 px-4 py-2 rounded border border-border hover:bg-secondary/20 transition-colors text-sm font-semibold"
            >
              거절
            </button>
          )}
          {onAccept && (
            <button
              onClick={onAccept}
              className="flex-1 px-4 py-2 rounded bg-accent text-accent-foreground hover:bg-secondary/90 transition-colors text-sm font-semibold"
            >
              승인
            </button>
          )}
        </div>
      )}
    </div>
  );
}
