import { Button } from "@/components/ui/button";
import { AlertCircle, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-background px-4">
      <div className="card-editorial w-full max-w-lg text-center">
        <div className="mb-6 flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
            <AlertCircle className="h-8 w-8 text-destructive" />
          </div>
        </div>
        <p className="text-caption mb-2 text-muted-foreground">404</p>
        <h1 className="h3 mb-3">페이지를 찾을 수 없습니다</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          요청한 화면이 없거나 이동되었습니다.
        </p>
        <Button onClick={() => setLocation("/dashboard")}>
          <Home className="mr-2 h-4 w-4" />
          대시보드로 이동
        </Button>
      </div>
    </div>
  );
}
