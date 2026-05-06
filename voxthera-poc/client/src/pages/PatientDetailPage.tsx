import { useEffect, useMemo, useState } from "react";
import { apiClient, toErrorState } from "@/api/client";
import type { AIGeneration, AiTaskType, Guide, Patient, Session, VoiceAnalysis } from "@/api/types";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  FileText,
  Loader2,
  Mic,
  Plus,
  Wand2,
} from "lucide-react";
import { Link, useParams } from "wouter";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { DraftBadge } from "@/components/DraftBadge";
import { ErrorState } from "@/components/ErrorState";
import { AIResultEditableDisplay } from "@/components/AIResultEditableDisplay";
import { toast } from "sonner";

const aiTaskLabels: Record<AiTaskType, string> = {
  "guardian-rewrite": "보호자 재작성",
  "structure-guide": "가이드 구조화",
  "risk-check": "위험 표현 점검",
  "session-summary": "세션 요약",
};

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString("ko-KR") : "-";
}

function shareUrlOf(guide: Guide) {
  if (guide.shareUrl) return guide.shareUrl;
  if (guide.shareToken) return `${window.location.origin}/g/${guide.shareToken}`;
  return "";
}

export default function PatientDetailPage() {
  const { patientId = "" } = useParams();
  const [activeTab, setActiveTab] = useState("sessions");
  const [patient, setPatient] = useState<Patient | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [guides, setGuides] = useState<Guide[]>([]);
  const [voiceAnalyses, setVoiceAnalyses] = useState<VoiceAnalysis[]>([]);
  const [aiResults, setAiResults] = useState<AIGeneration[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const [sessionNotes, setSessionNotes] = useState("");
  const [guideTitle, setGuideTitle] = useState("");
  const [guideContent, setGuideContent] = useState("");
  const [voiceAudioUrl, setVoiceAudioUrl] = useState("");
  const [analysisLookupId, setAnalysisLookupId] = useState("");
  const [aiInputText, setAiInputText] = useState("");

  const selectedGuide = useMemo(() => guides[0], [guides]);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [patientData, sessionData, guideData] = await Promise.all([
        apiClient.getPatient(patientId),
        apiClient.listSessions(patientId),
        apiClient.listGuides(patientId),
      ]);
      setPatient(patientData);
      setSessions(sessionData);
      setGuides(guideData);
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [patientId]);

  const runPending = async (key: string, action: () => Promise<void>) => {
    setPendingKey(key);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setPendingKey(null);
    }
  };

  const createSession = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!sessionNotes.trim()) return;
    await runPending("session", async () => {
      const session = await apiClient.createSession(patientId, { notes: sessionNotes.trim() });
      setSessions((prev) => [session, ...prev]);
      setSessionNotes("");
      toast.success("세션이 저장되었습니다.");
    });
  };

  const createGuide = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!guideTitle.trim() || !guideContent.trim()) return;
    await runPending("guide", async () => {
      const guide = await apiClient.createGuide(patientId, {
        title: guideTitle.trim(),
        content: guideContent.trim(),
      });
      setGuides((prev) => [guide, ...prev]);
      setGuideTitle("");
      setGuideContent("");
      toast.success("가이드 초안이 생성되었습니다.");
    });
  };

  const approveGuide = async (guideId: string) => {
    await runPending(`approve-${guideId}`, async () => {
      const guide = await apiClient.approveGuide(guideId);
      setGuides((prev) => prev.map((item) => (item.id === guideId ? { ...item, ...guide } : item)));
    });
  };

  const shareGuide = async (guideId: string) => {
    await runPending(`share-${guideId}`, async () => {
      const guide = await apiClient.createGuideShareLink(guideId);
      setGuides((prev) => prev.map((item) => (item.id === guideId ? { ...item, ...guide } : item)));
    });
  };

  const copyShareUrl = async (guide: Guide) => {
    const url = shareUrlOf(guide);
    if (!url) return;
    await navigator.clipboard.writeText(url);
    toast.success("공유 링크를 복사했습니다.");
  };

  const createVoiceAnalysis = async (event: React.FormEvent) => {
    event.preventDefault();
    await runPending("voice", async () => {
      const analysis = await apiClient.createVoiceAnalysis(patientId, {
        audioUrl: voiceAudioUrl.trim() || undefined,
      });
      setVoiceAnalyses((prev) => [analysis, ...prev]);
      setAnalysisLookupId(analysis.id);
      setVoiceAudioUrl("");
    });
  };

  const lookupVoiceAnalysis = async () => {
    if (!analysisLookupId.trim()) return;
    await runPending("voice-lookup", async () => {
      const analysis = await apiClient.getVoiceAnalysis(analysisLookupId.trim());
      setVoiceAnalyses((prev) => [analysis, ...prev.filter((item) => item.id !== analysis.id)]);
    });
  };

  const runAi = async (taskType: AiTaskType) => {
    if (!aiInputText.trim()) return;
    await runPending(`ai-${taskType}`, async () => {
      const result = await apiClient.runAiTask(taskType, {
        input_text: aiInputText.trim(),
        patient_id: patientId,
        guide_id: selectedGuide?.id,
      });
      setAiResults((prev) => [result, ...prev]);
    });
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSkeleton count={3} variant="card" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/patients">
            <button className="rounded-lg p-2 transition-colors hover:bg-secondary/20">
              <ArrowLeft className="h-5 w-5" />
            </button>
          </Link>
          <div className="flex-1">
            <h1 className="h2 mb-2">{patient?.name || "환자 상세"}</h1>
            <p className="text-muted-foreground">ID: {patientId}</p>
          </div>
        </div>

        {error && <ErrorState code={error.code} message={error.message} onRetry={() => setError(null)} />}

        <Card className="card-editorial">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
            <div className="pb-6 md:border-r md:pb-0">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">환자명</p>
              <p className="text-lg font-semibold text-foreground">{patient?.name || "-"}</p>
            </div>
            <div className="pb-6 md:border-r md:pb-0">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">나이</p>
              <p className="text-lg font-semibold text-foreground">{patient?.age ?? "-"}</p>
            </div>
            <div className="pb-6 md:col-span-2 md:pb-0">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">메모</p>
              <p className="text-sm text-foreground">{patient?.notes || "-"}</p>
            </div>
          </div>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 rounded-lg border border-border bg-muted/50 p-1">
            <TabsTrigger value="sessions" className="gap-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <FileText className="h-4 w-4" /> <span className="hidden sm:inline">세션</span>
            </TabsTrigger>
            <TabsTrigger value="guides" className="gap-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <BookOpen className="h-4 w-4" /> <span className="hidden sm:inline">가이드</span>
            </TabsTrigger>
            <TabsTrigger value="voice" className="gap-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Mic className="h-4 w-4" /> <span className="hidden sm:inline">음성분석</span>
            </TabsTrigger>
            <TabsTrigger value="ai" className="gap-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm">
              <Wand2 className="h-4 w-4" /> <span className="hidden sm:inline">AI 보조</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sessions" className="space-y-4">
            <Card className="card-editorial">
              <form onSubmit={createSession} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="h4 font-semibold">세션 기록</h3>
                  <Button disabled={pendingKey === "session"}>
                    {pendingKey === "session" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    저장
                  </Button>
                </div>
                <textarea className="input-editorial min-h-28 resize-none" value={sessionNotes} onChange={(event) => setSessionNotes(event.target.value)} placeholder="세션 메모를 입력하세요." />
              </form>
            </Card>
            {sessions.length === 0 ? (
              <EmptyState icon={FileText} title="세션이 없습니다" description="새 세션을 기록하여 시작하세요." />
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <Card key={session.id} className="card-editorial p-4">
                    <p className="mb-2 text-xs text-muted-foreground">{formatDate(session.createdAt || session.date)}</p>
                    <p className="whitespace-pre-wrap text-sm">{session.notes || session.summary || "내용 없음"}</p>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="guides" className="space-y-4">
            <Card className="card-editorial">
              <form onSubmit={createGuide} className="space-y-4">
                <h3 className="h4 font-semibold">가이드 작성</h3>
                <input className="input-editorial" value={guideTitle} onChange={(event) => setGuideTitle(event.target.value)} placeholder="가이드 제목" />
                <textarea className="input-editorial min-h-28 resize-none" value={guideContent} onChange={(event) => setGuideContent(event.target.value)} placeholder="보호자에게 공유할 내용을 입력하세요." />
                <Button disabled={pendingKey === "guide"}>초안 생성</Button>
              </form>
            </Card>
            {guides.length === 0 ? (
              <EmptyState icon={BookOpen} title="가이드가 없습니다" description="새 가이드를 작성하여 시작하세요." />
            ) : (
              <div className="space-y-3">
                {guides.map((guide) => (
                  <Card key={guide.id} className="card-editorial p-4">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="h5 font-semibold">{guide.title}</h4>
                          {guide.status === "draft" && <DraftBadge size="sm" />}
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">{formatDate(guide.createdAt)}</p>
                      </div>
                      <span className="text-xs font-semibold uppercase text-muted-foreground">{guide.status}</span>
                    </div>
                    <p className="mb-4 whitespace-pre-wrap text-sm">{guide.content}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" disabled={guide.status !== "draft"} onClick={() => approveGuide(guide.id)}>
                        <Check className="mr-2 h-4 w-4" /> 승인
                      </Button>
                      <Button size="sm" variant="outline" disabled={guide.status === "draft"} onClick={() => shareGuide(guide.id)}>
                        공유 링크 발급
                      </Button>
                      {shareUrlOf(guide) && (
                        <Button size="sm" variant="outline" onClick={() => copyShareUrl(guide)}>
                          <Copy className="mr-2 h-4 w-4" /> 링크 복사
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="voice" className="space-y-4">
            <Card className="card-editorial">
              <form onSubmit={createVoiceAnalysis} className="space-y-4">
                <h3 className="h4 font-semibold">음성분석 요청</h3>
                <input className="input-editorial" value={voiceAudioUrl} onChange={(event) => setVoiceAudioUrl(event.target.value)} placeholder="오디오 URL 또는 저장소 경로" />
                <Button disabled={pendingKey === "voice"}>분석 요청</Button>
              </form>
            </Card>
            <Card className="card-editorial">
              <div className="flex flex-col gap-3 md:flex-row">
                <input className="input-editorial" value={analysisLookupId} onChange={(event) => setAnalysisLookupId(event.target.value)} placeholder="분석 ID" />
                <Button variant="outline" onClick={lookupVoiceAnalysis}>결과 조회</Button>
              </div>
            </Card>
            {voiceAnalyses.length === 0 ? (
              <EmptyState icon={Mic} title="음성분석이 없습니다" description="분석 요청을 생성하거나 결과를 조회하세요." />
            ) : (
              <div className="space-y-3">
                {voiceAnalyses.map((analysis) => (
                  <Card key={analysis.id} className="card-editorial p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{analysis.id}</span>
                      <span className="text-xs font-semibold">{analysis.status}</span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm">{analysis.transcription || analysis.transcript || "전사 결과가 아직 없습니다."}</p>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="ai" className="space-y-4">
            <Card className="card-editorial space-y-4">
              <h3 className="h4 font-semibold">AI 보조</h3>
              <p className="text-sm text-muted-foreground">AI 결과는 검토용 초안이며 항상 Draft로 표시됩니다.</p>
              <textarea className="input-editorial min-h-32 resize-none" value={aiInputText} onChange={(event) => setAiInputText(event.target.value)} placeholder="AI 보조에 전달할 내용을 입력하세요." />
              <div className="grid grid-cols-1 gap-2 md:grid-cols-4">
                {(Object.keys(aiTaskLabels) as AiTaskType[]).map((taskType) => (
                  <Button key={taskType} variant="outline" disabled={pendingKey === `ai-${taskType}`} onClick={() => runAi(taskType)}>
                    {pendingKey === `ai-${taskType}` ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                    {aiTaskLabels[taskType]}
                  </Button>
                ))}
              </div>
            </Card>
            {aiResults.length === 0 ? (
              <EmptyState icon={Wand2} title="AI 초안이 없습니다" description="원문을 입력하고 보조 기능을 실행하세요." />
            ) : (
              <div className="space-y-4">
                {aiResults.map((result, index) => (
                  <AIResultEditableDisplay key={`${result.taskType}-${index}`} taskType={result.taskType} outputText={result.outputText || "응답 내용이 비어 있습니다."} warnings={result.warnings} status="draft" />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
