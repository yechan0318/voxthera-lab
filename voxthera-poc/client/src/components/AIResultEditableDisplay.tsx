import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DraftBadge } from "@/components/DraftBadge";
import { AlertCircle, Edit2, Check, X } from "lucide-react";

interface AIResultEditableDisplayProps {
  taskType: "guardian-rewrite" | "structure-guide" | "risk-check" | "session-summary";
  outputText: string;
  warnings?: string[];
  status?: "draft" | "approved";
  onSave?: (newText: string) => void;
  onApprove?: () => void;
  onReject?: () => void;
  isLoading?: boolean;
}

const taskTypeLabels: Record<string, string> = {
  "guardian-rewrite": "보호자 재작성",
  "structure-guide": "가이드 구조화",
  "risk-check": "위험 요소 검토",
  "session-summary": "세션 요약",
};

export function AIResultEditableDisplay({
  taskType,
  outputText,
  warnings,
  status = "draft",
  onSave,
  onApprove,
  onReject,
  isLoading = false,
}: AIResultEditableDisplayProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(outputText);

  const handleSave = () => {
    onSave?.(editedText);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditedText(outputText);
    setIsEditing(false);
  };

  return (
    <Card className="card-editorial">
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <h4 className="h4">{taskTypeLabels[taskType]}</h4>
              {status === "draft" && <DraftBadge size="sm" />}
            </div>
            <p className="text-xs text-muted-foreground">
              AI가 생성한 결과입니다. 필요시 수정 후 승인하세요.
            </p>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              disabled={isLoading}
              className="p-2 rounded hover:bg-secondary/20 transition-colors disabled:opacity-50"
              title="편집"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Warnings */}
        {warnings && warnings.length > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-orange-900 mb-1">주의</p>
                <ul className="text-xs text-orange-800 space-y-1">
                  {warnings.map((warning, index) => (
                    <li key={index}>• {warning}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        {isEditing ? (
          <textarea
            value={editedText}
            onChange={(e) => setEditedText(e.target.value)}
            className="input-editorial min-h-48 resize-none"
            placeholder="AI 결과를 수정하세요"
          />
        ) : (
          <div className="bg-secondary/10 rounded p-4 min-h-24">
            <p className="text-sm whitespace-pre-wrap">{outputText}</p>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button
                onClick={handleSave}
                disabled={isLoading || !editedText.trim()}
                className="flex-1"
              >
                {isLoading && <span className="animate-spin mr-2">⏳</span>}
                저장
              </Button>
              <Button onClick={handleCancel} disabled={isLoading} variant="outline">
                취소
              </Button>
            </>
          ) : (
            <>
              {status === "draft" && (
                <>
                  <Button
                    onClick={onApprove}
                    disabled={isLoading}
                    className="flex-1 flex items-center justify-center gap-2"
                  >
                    <Check className="w-4 h-4" />
                    승인
                  </Button>
                  <Button
                    onClick={onReject}
                    disabled={isLoading}
                    variant="outline"
                    className="flex items-center justify-center gap-2"
                  >
                    <X className="w-4 h-4" />
                    거절
                  </Button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </Card>
  );
}
