import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { apiClient, toErrorState } from "@/api/client";
import type { EventType, Guide, GuideEvent } from "@/api/types";
import { Card } from "@/components/ui/card";
import { CheckCircle2, AlertCircle, HelpCircle, Loader2, Send } from "lucide-react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";

const eventLabels: Record<EventType, string> = {
  COMPLETED: "완료 알림이 전송되었습니다",
  DIFFICULT: "어려움 피드백이 전송되었습니다",
  QUESTION: "질문이 전송되었습니다",
};

export default function GuardianSharePage() {
  const { shareToken = "" } = useParams();
  const [guide, setGuide] = useState<Guide | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);
  const [submittingEvent, setSubmittingEvent] = useState(false);
  const [events, setEvents] = useState<GuideEvent[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventType | null>(null);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const loadGuide = async () => {
    setLoading(true);
    setError(null);
    try {
      setGuide(await apiClient.getSharedGuide(shareToken));
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGuide();
  }, [shareToken]);

  const handleEventSubmit = async (eventType: EventType) => {
    setSubmittingEvent(true);
    setError(null);
    try {
      const event = await apiClient.createGuardianEvent(shareToken, {
        type: eventType,
        note: feedback.trim() || undefined,
      });
      setEvents((prev) => [
        { ...event, type: event.type || eventType, createdAt: event.createdAt || new Date().toISOString() },
        ...prev,
      ]);
      setSubmitted(true);
      setTimeout(() => {
        setSubmitted(false);
        setSelectedEvent(null);
        setFeedback("");
      }, 2000);
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setSubmittingEvent(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="mx-auto max-w-2xl py-8">
          <LoadingSkeleton count={3} variant="card" />
        </div>
      </div>
    );
  }

  if (error && !guide) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <ErrorState code={error.code} message={error.message} onRetry={loadGuide} />
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <EmptyState icon={AlertCircle} title="가이드를 찾을 수 없습니다" description="유효한 공유 링크인지 확인하세요." />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-[env(safe-area-inset-bottom)]">
      <div className="bg-gradient-to-r from-primary to-primary/80 px-4 py-7 text-primary-foreground md:py-10">
        <div className="mx-auto max-w-xl">
          <h1 className="h3 mb-2 font-bold md:h2">공유 가이드</h1>
          <p className="text-sm text-primary-foreground/90 md:text-base">
            치료사가 공유한 가이드를 확인하고 진행 상황을 알려주세요.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-xl px-4 py-6 md:py-8">
        {error && (
          <div className="mb-6">
            <ErrorState code={error.code} message={error.message} onRetry={() => setError(null)} />
          </div>
        )}

        <Card className="card-editorial mb-6 md:mb-8">
          <div className="mb-6 border-b border-border pb-6 md:mb-8 md:pb-8">
            <h2 className="h4 mb-2 font-bold md:h3">{guide.title}</h2>
            <p className="text-xs text-muted-foreground md:text-sm">
              치료사가 작성한 보호자용 가이드입니다.
            </p>
          </div>

          <div className="mb-6 md:mb-8">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-foreground md:text-base">
              {guide.content}
            </p>
          </div>

          {guide.steps && guide.steps.length > 0 && (
            <div className="border-t border-border pt-6 md:pt-8">
              <h3 className="h5 mb-4 font-semibold md:h4">단계별 진행</h3>
              <div className="space-y-3">
                {guide.steps.map((step, index) => (
                  <div key={`${step}-${index}`} className="flex items-start gap-4">
                    <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground md:h-10 md:w-10 md:text-base">
                      {index + 1}
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-sm text-foreground md:text-base">{step}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <Card className="card-editorial">
          <h3 className="h5 mb-2 font-semibold md:h4">진행 상황 보고</h3>
          <p className="mb-6 text-xs text-muted-foreground md:text-sm">
            가이드를 완료했거나 어려운 부분이 있으면 아래에서 선택해주세요.
          </p>

          <div className="mb-6 grid grid-cols-1 gap-3 md:grid-cols-3 md:gap-4">
            <button
              onClick={() => setSelectedEvent("COMPLETED")}
              className={`min-h-20 rounded-lg border-2 p-4 transition-all md:p-5 ${selectedEvent === "COMPLETED" ? "border-success bg-success/10" : "border-success/30 bg-success/5"}`}
            >
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success md:h-6 md:w-6" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-semibold text-success md:text-base">완료했어요</p>
                  <p className="mt-1 text-xs text-success/70">가이드를 완료했습니다</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => setSelectedEvent("DIFFICULT")}
              className={`min-h-20 rounded-lg border-2 p-4 transition-all md:p-5 ${selectedEvent === "DIFFICULT" ? "border-orange-500 bg-orange-500/10" : "border-orange-500/30 bg-orange-500/5"}`}
            >
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-orange-600 md:h-6 md:w-6" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-semibold text-orange-600 md:text-base">어려워요</p>
                  <p className="mt-1 text-xs text-orange-600/70">어려운 부분이 있습니다</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => setSelectedEvent("QUESTION")}
              className={`min-h-20 rounded-lg border-2 p-4 transition-all md:p-5 ${selectedEvent === "QUESTION" ? "border-blue-500 bg-blue-500/10" : "border-blue-500/30 bg-blue-500/5"}`}
            >
              <div className="flex items-start gap-3">
                <HelpCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-600 md:h-6 md:w-6" />
                <div className="flex-1 text-left">
                  <p className="text-sm font-semibold text-blue-600 md:text-base">질문있어요</p>
                  <p className="mt-1 text-xs text-blue-600/70">궁금한 점이 있습니다</p>
                </div>
              </div>
            </button>
          </div>

          {selectedEvent && (
            <div className="mb-4 animate-in fade-in">
              <label className="mb-2 block text-sm font-semibold text-foreground">
                추가 의견 (선택사항)
              </label>
              <textarea
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                placeholder="치료사에게 전달하고 싶은 의견을 작성해주세요."
                className="input-editorial min-h-24 w-full resize-none text-sm md:text-base"
              />
            </div>
          )}

          {submitted && selectedEvent && (
            <div className="mb-4 animate-in fade-in rounded-lg border border-success/30 bg-success/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-success" />
                <div>
                  <p className="text-sm font-semibold text-success md:text-base">
                    {eventLabels[selectedEvent]}
                  </p>
                  <p className="mt-1 text-xs text-success/70">치료사가 확인할 수 있습니다.</p>
                </div>
              </div>
            </div>
          )}

          {selectedEvent && !submitted && (
            <button
              onClick={() => handleEventSubmit(selectedEvent)}
              disabled={submittingEvent}
              className="btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2 text-sm md:text-base"
            >
              {submittingEvent ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  전송 중...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  피드백 전송
                </>
              )}
            </button>
          )}
        </Card>

        {events.length > 0 && (
          <Card className="card-editorial mt-6 md:mt-8">
            <h3 className="h5 mb-4 font-semibold md:h4">활동 기록</h3>
            <div className="space-y-4">
              {events.map((event, index) => (
                <div key={event.id || index} className="flex gap-4 border-b border-border pb-4 last:border-b-0 last:pb-0">
                  <div className="mt-1 flex-shrink-0">
                    {event.type === "COMPLETED" && <CheckCircle2 className="h-5 w-5 text-success" />}
                    {event.type === "DIFFICULT" && <AlertCircle className="h-5 w-5 text-orange-600" />}
                    {event.type === "QUESTION" && <HelpCircle className="h-5 w-5 text-blue-600" />}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">
                      {event.type === "COMPLETED" ? "완료" : event.type === "DIFFICULT" ? "어려움" : "질문"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(event.createdAt || event.timestamp || Date.now()).toLocaleString("ko-KR")}
                    </p>
                    {event.note && <p className="mt-1 text-sm text-foreground">{event.note}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
