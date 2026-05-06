import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { apiClient, toErrorState } from "@/api/client";
import type { GuideEvent, Patient, Session } from "@/api/types";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { Link } from "wouter";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";

export default function TherapistDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [events, setEvents] = useState<GuideEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const patientData = await apiClient.listPatients();
      const sessionGroups = await Promise.all(
        patientData.slice(0, 8).map((patient) => apiClient.listSessions(patient.patientId))
      );
      const guideGroups = await Promise.all(
        patientData.slice(0, 8).map((patient) => apiClient.listGuides(patient.patientId))
      );
      const eventGroups = await Promise.all(
        guideGroups
          .flat()
          .slice(0, 8)
          .map((guide) => apiClient.listGuideEvents(guide.id))
      );
      setPatients(patientData);
      setSessions(sessionGroups.flat());
      setEvents(eventGroups.flat());
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) loadDashboard();
  }, [authLoading]);

  const recentPatients = useMemo(() => patients.slice(0, 5), [patients]);
  const eventCounts = useMemo(
    () =>
      events.reduce(
        (acc, event) => {
          acc[event.type] += 1;
          return acc;
        },
        { COMPLETED: 0, DIFFICULT: 0, QUESTION: 0 }
      ),
    [events]
  );

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <div className="space-y-8">
          <LoadingSkeleton count={3} variant="card" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="h2 mb-2">대시보드</h1>
            <p className="text-subtitle text-muted-foreground">
              {user?.name || "치료사"}님, 오늘의 업무 흐름을 확인하세요.
            </p>
          </div>
          <Link href="/patients/new">
            <button className="btn-primary inline-flex items-center gap-2 whitespace-nowrap">
              <Plus className="h-4 w-4" />
              새 환자 등록
            </button>
          </Link>
        </div>

        {error && <ErrorState code={error.code} message={error.message} onRetry={loadDashboard} />}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="card-editorial">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-caption mb-2 text-muted-foreground">총 환자 수</p>
                <p className="text-3xl font-bold text-foreground">{patients.length}</p>
              </div>
              <Users className="h-8 w-8 text-primary opacity-20" />
            </div>
          </div>
          <div className="card-editorial">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-caption mb-2 text-muted-foreground">최근 세션</p>
                <p className="text-3xl font-bold text-foreground">{sessions.length}</p>
              </div>
              <Calendar className="h-8 w-8 text-accent opacity-20" />
            </div>
          </div>
          <div className="card-editorial">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-caption mb-2 text-muted-foreground">보호자 이벤트</p>
                <p className="text-3xl font-bold text-foreground">{events.length}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-destructive opacity-20" />
            </div>
          </div>
          <div className="card-editorial">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-caption mb-2 text-muted-foreground">완료</p>
                <p className="text-3xl font-bold text-foreground">{eventCounts.COMPLETED}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-primary opacity-20" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card className="card-editorial">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h3 className="h4 mb-1">최근 환자</h3>
                  <p className="text-sm text-muted-foreground">최근 등록된 환자들</p>
                </div>
                <Link href="/patients">
                  <button className="text-sm font-semibold text-primary hover:text-primary/80">
                    모두 보기
                  </button>
                </Link>
              </div>
              {recentPatients.length > 0 ? (
                <div className="space-y-3">
                  {recentPatients.map((patient) => (
                    <Link key={patient.patientId} href={`/patients/${patient.patientId}`} className="block">
                      <button className="w-full rounded-lg border border-border p-4 text-left transition-all group">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-foreground transition-colors group-hover:text-primary">
                              {patient.name}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {patient.age ? `${patient.age}세` : "나이 미입력"}
                            </p>
                          </div>
                          <span className="text-xs text-muted-foreground">{patient.patientId}</span>
                        </div>
                      </button>
                    </Link>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="환자가 없습니다"
                  description="새 환자를 등록하여 시작하세요."
                  action={{ label: "환자 등록", onClick: () => (window.location.href = "/patients/new") }}
                />
              )}
            </Card>
          </div>
          <div>
            <Card className="card-editorial">
              <div className="mb-6">
                <h3 className="h4 mb-1">최근 활동</h3>
                <p className="text-sm text-muted-foreground">보호자 피드백</p>
              </div>
              {events.length > 0 ? (
                <div className="space-y-3">
                  {events.slice(0, 5).map((event, index) => (
                    <div key={event.id || index} className="rounded-lg border border-border bg-secondary/10 p-3">
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {event.type === "COMPLETED" ? "완료" : event.type === "DIFFICULT" ? "어려움" : "질문"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {new Date(event.createdAt || event.timestamp || Date.now()).toLocaleString("ko-KR")}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState icon={AlertCircle} title="활동이 없습니다" description="보호자가 가이드를 완료하면 표시됩니다." />
              )}
            </Card>
          </div>
        </div>

        <Card className="card-editorial">
          <h3 className="h4 mb-5">빠른 작업</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Link href="/patients">
              <button className="h-full w-full rounded-lg border-2 border-border p-5 text-left transition-colors hover:border-primary/50">
                <Users className="mb-3 h-6 w-6 text-primary/70" />
                <p className="mb-1 text-base font-semibold text-foreground">환자 관리</p>
                <p className="text-sm text-muted-foreground">환자 목록 조회 및 상세 이동</p>
              </button>
            </Link>
            <Link href="/patients/new">
              <button className="h-full w-full rounded-lg border-2 border-border p-5 text-left transition-colors hover:border-accent">
                <Calendar className="mb-3 h-6 w-6 text-accent" />
                <p className="mb-1 text-base font-semibold text-foreground">신규 등록</p>
                <p className="text-sm text-muted-foreground">새 환자를 즉시 등록</p>
              </button>
            </Link>
            <Link href="/events/demo">
              <button className="h-full w-full rounded-lg border-2 border-border p-5 text-left transition-colors hover:border-primary/50">
                <TrendingUp className="mb-3 h-6 w-6 text-primary/70" />
                <p className="mb-1 text-base font-semibold text-foreground">이벤트 확인</p>
                <p className="text-sm text-muted-foreground">보호자 활동 타임라인 확인</p>
              </button>
            </Link>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
