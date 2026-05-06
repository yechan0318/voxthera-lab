interface LoadingSkeletonProps {
  count?: number;
  height?: string;
  variant?: "text" | "card" | "table";
}

export function LoadingSkeleton({ count = 1, height = "h-4", variant = "text" }: LoadingSkeletonProps) {
  if (variant === "card") {
    return (
      <div className="space-y-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="card-editorial space-y-4">
            <div className="skeleton h-6 w-1/2" />
            <div className="space-y-2">
              <div className="skeleton h-4 w-full" />
              <div className="skeleton h-4 w-5/6" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div className="space-y-2">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <div className="skeleton h-12 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`skeleton w-full ${height}`} />
      ))}
    </div>
  );
}
