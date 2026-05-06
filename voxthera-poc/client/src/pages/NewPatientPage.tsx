import { useState } from "react";
import { apiClient, toErrorState } from "@/api/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { ErrorState } from "@/components/ErrorState";

type FormData = {
  name: string;
  age?: number;
  notes?: string;
};

export default function NewPatientPage() {
  const [, setLocation] = useLocation();
  const [formData, setFormData] = useState<FormData>({
    name: "",
    age: undefined,
    notes: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === "age" ? (value ? Number(value) : undefined) : value,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!formData.name.trim()) {
      setError({ code: "VALIDATION_ERROR", message: "환자명을 입력하세요." });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const patient = await apiClient.createPatient({
        name: formData.name.trim(),
        age: formData.age,
        notes: formData.notes?.trim() || undefined,
      });
      setLocation(`/patients/${patient.patientId}`);
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/patients">
            <button className="rounded-lg p-2 transition-colors hover:bg-secondary/20">
              <ArrowLeft className="h-5 w-5" />
            </button>
          </Link>
          <div>
            <h1 className="h2 mb-2">새 환자 등록</h1>
            <p className="text-muted-foreground">업무에 필요한 기본 정보를 입력합니다.</p>
          </div>
        </div>

        <Card className="card-editorial max-w-2xl">
          {error && (
            <div className="mb-6">
              <ErrorState code={error.code} message={error.message} onRetry={() => setError(null)} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-semibold">
                환자명 <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="환자의 이름을 입력하세요"
                className="input-editorial"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">나이</label>
              <input
                type="number"
                name="age"
                value={formData.age ?? ""}
                onChange={handleChange}
                placeholder="나이를 입력하세요"
                className="input-editorial"
                min="0"
                max="150"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold">메모</label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                placeholder="업무에 필요한 참고사항을 입력하세요"
                className="input-editorial min-h-24 resize-none"
              />
            </div>

            <div className="flex flex-col gap-3 pt-4 sm:flex-row">
              <Link href="/patients">
                <Button type="button" variant="outline" className="w-full sm:w-auto">
                  취소
                </Button>
              </Link>
              <Button disabled={loading} className="w-full sm:w-auto">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {loading ? "등록 중..." : "환자 등록"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </DashboardLayout>
  );
}
