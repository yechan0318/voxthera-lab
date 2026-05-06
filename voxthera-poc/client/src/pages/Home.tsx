import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Home() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    setLocation("/dashboard");
  }, [setLocation]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="card-editorial max-w-sm text-center">
        <h1 className="h4 mb-2">VoxThera</h1>
        <p className="text-sm text-muted-foreground">업무 화면으로 이동 중입니다.</p>
      </div>
    </div>
  );
}
