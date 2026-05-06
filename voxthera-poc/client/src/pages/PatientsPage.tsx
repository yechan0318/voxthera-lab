import { useEffect, useMemo, useState } from "react";
import { apiClient, toErrorState } from "@/api/client";
import type { Patient } from "@/api/types";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Users, Search, Plus, ChevronRight, Filter } from "lucide-react";
import { Link } from "wouter";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";

export default function PatientsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const loadPatients = async () => {
    setIsLoading(true);
    setError(null);
    try {
      setPatients(await apiClient.listPatients());
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const keyword = searchTerm.toLowerCase();
    return patients.filter(
      (patient) =>
        patient.name.toLowerCase().includes(keyword) ||
        patient.patientId.toLowerCase().includes(keyword)
    );
  }, [patients, searchTerm]);

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <LoadingSkeleton count={5} variant="card" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="h2 mb-2">환자 관리</h1>
            <p className="text-subtitle text-muted-foreground">
              등록된 환자 {filteredPatients.length}명
            </p>
          </div>
          <Link href="/patients/new">
            <button className="btn-primary inline-flex items-center gap-2 whitespace-nowrap">
              <Plus className="h-4 w-4" />
              새 환자 등록
            </button>
          </Link>
        </div>

        {error && (
          <ErrorState code={error.code} message={error.message} onRetry={loadPatients} />
        )}

        <Card className="card-editorial">
          <div className="flex flex-col gap-3 md:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="환자명 또는 ID로 검색..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="input-editorial pl-10"
              />
            </div>
            <button className="btn-outline inline-flex items-center gap-2 whitespace-nowrap">
              <Filter className="h-4 w-4" />
              필터
            </button>
          </div>
        </Card>

        {filteredPatients.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPatients.map((patient) => (
              <Link key={patient.patientId} href={`/patients/${patient.patientId}`}>
                <button className="card-editorial h-full text-left transition-all group">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="h5 mb-1 text-foreground transition-colors group-hover:text-primary">
                        {patient.name}
                      </h4>
                      <p className="text-caption text-muted-foreground">{patient.patientId}</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                  </div>

                  <div className="space-y-2 border-t border-border pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">나이</span>
                      <span className="text-sm font-medium">
                        {patient.age ? `${patient.age}세` : "미입력"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">메모</span>
                      <span className="max-w-36 truncate text-sm font-medium">
                        {patient.notes || "-"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">등록일</span>
                      <span className="text-sm font-medium">
                        {patient.createdAt
                          ? new Date(patient.createdAt).toLocaleDateString("ko-KR")
                          : "-"}
                      </span>
                    </div>
                  </div>
                </button>
              </Link>
            ))}
          </div>
        ) : (
          <Card className="card-editorial">
            <EmptyState
              icon={Users}
              title={searchTerm ? "검색 결과가 없습니다" : "환자가 없습니다"}
              description={
                searchTerm ? "다른 검색어를 시도해주세요." : "새 환자를 등록하여 시작하세요."
              }
              action={
                !searchTerm
                  ? {
                      label: "환자 등록",
                      onClick: () => (window.location.href = "/patients/new"),
                    }
                  : undefined
              }
            />
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
