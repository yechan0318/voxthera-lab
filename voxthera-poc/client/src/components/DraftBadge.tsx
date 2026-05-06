import { AlertCircle } from "lucide-react";

interface DraftBadgeProps {
  size?: "sm" | "md";
  showWarning?: boolean;
}

export function DraftBadge({ size = "md", showWarning = true }: DraftBadgeProps) {
  const sizeClasses = {
    sm: "px-2 py-1 text-xs",
    md: "px-3 py-1.5 text-sm",
  };

  return (
    <div className={`badge-draft ${sizeClasses[size]} flex items-center gap-1.5`}>
      {showWarning && <AlertCircle className="w-3 h-3" />}
      <span className="font-semibold uppercase tracking-wider">초안</span>
    </div>
  );
}
