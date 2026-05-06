import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { FileText, CheckCircle2, Share2, AlertCircle, Loader2, ChevronRight } from "lucide-react";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { DraftBadge } from "@/components/DraftBadge";
import { AIResultEditableDisplay } from "@/components/AIResultEditableDisplay";

type GuideStep = "draft" | "ai-review" | "approve" | "share";

interface GuideData {
  id: string;
  title: string;
  content: string;
  aiSuggestions: {
    taskType: "guardian-rewrite" | "structure-guide" | "risk-check" | "session-summary";
    outputText: string;
    warnings: string[];
  }[];
  status: "draft" | "approved" | "shared";
  shareToken?: string;
}

export default function GuideFlowPage() {
  const [currentStep, setCurrentStep] = useState<GuideStep>("draft");
  const [guideData, setGuideData] = useState<GuideData>({
    id: "guide-001",
    title: "새로운 가이드",
    content: "",
    aiSuggestions: [],
    status: "draft",
  });
  const [loading, setLoading] = useState(false);

  const steps: { id: GuideStep; label: string; icon: any }[] = [
    { id: "draft", label: "작성", icon: FileText },
    { id: "ai-review", label: "AI 검토", icon: AlertCircle },
    { id: "approve", label: "승인", icon: CheckCircle2 },
    { id: "share", label: "공유", icon: Share2 },
  ];

  const handleRequestAI = async () => {
    setLoading(true);
    // Simulate AI processing
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setGuideData((prev) => ({
      ...prev,
      aiSuggestions: [
        {
          taskType: "structure-guide",
          outputText: "제안된 가이드 구조: 1. 소개 2. 주요 내용 3. 실습 4. 마무리",
          warnings: ["구조가 너무 단순할 수 있습니다"],
        },
        {
          taskType: "risk-check",
          outputText: "위험 요소 검토 완료: 안전성 확인됨",
          warnings: [],
        },
      ],
    }));
    setCurrentStep("ai-review");
    setLoading(false);
  };

  const handleApprove = async () => {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setGuideData((prev) => ({ ...prev, status: "approved" }));
    setCurrentStep("approve");
    setLoading(false);
  };

  const handleShare = async () => {
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setGuideData((prev) => ({
      ...prev,
      status: "shared",
      shareToken: "share_" + Math.random().toString(36).substr(2, 9),
    }));
    setCurrentStep("share");
    setLoading(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="h2 mb-2">가이드 작성 및 공유</h1>
          <p className="text-subtitle text-muted-foreground">
            AI 보조를 받아 가이드를 작성하고 보호자에게 공유하세요.
          </p>
        </div>

        {/* Progress Steps */}
        <Card className="card-editorial">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => {
              const StepIcon = step.icon;
              const isActive = currentStep === step.id;
              const isCompleted = steps.findIndex((s) => s.id === currentStep) > index;

              return (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center flex-1">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center mb-2 transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-md"
                          : isCompleted
                            ? "bg-success text-success-foreground"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <StepIcon className="w-6 h-6" />
                      )}
                    </div>
                    <p className={`text-xs font-semibold text-center ${isActive ? "text-primary" : "text-muted-foreground"}`}>
                      {step.label}
                    </p>
                  </div>

                  {index < steps.length - 1 && (
                    <div
                      className={`h-1 flex-1 mx-2 mb-6 rounded-full transition-all ${
                        isCompleted ? "bg-success" : "bg-border"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        {/* Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {/* Draft Step */}
            {currentStep === "draft" && (
              <Card className="card-editorial space-y-6">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    가이드 제목
                  </label>
                  <input
                    type="text"
                    value={guideData.title}
                    onChange={(e) =>
                      setGuideData((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="w-full px-4 py-3 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="가이드 제목을 입력하세요"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    가이드 내용
                  </label>
                  <textarea
                    value={guideData.content}
                    onChange={(e) =>
                      setGuideData((prev) => ({ ...prev, content: e.target.value }))
                    }
                    className="w-full px-4 py-3 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary min-h-64"
                    placeholder="가이드 내용을 작성하세요"
                  />
                </div>

                <button
                  onClick={handleRequestAI}
                  disabled={loading || !guideData.content}
                  className="btn-primary w-full inline-flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      AI 분석 중...
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4" />
                      AI 보조 요청
                    </>
                  )}
                </button>
              </Card>
            )}

            {/* AI Review Step */}
            {currentStep === "ai-review" && (
              <div className="space-y-4">
                {guideData.aiSuggestions.map((suggestion, index) => (
                  <AIResultEditableDisplay
                    key={index}
                    taskType={suggestion.taskType}
                    outputText={suggestion.outputText}
                    warnings={suggestion.warnings}
                  />
                ))}

                <div className="flex gap-3 pt-4">
                  <button
                    onClick={() => setCurrentStep("draft")}
                    className="btn-outline flex-1"
                  >
                    이전
                  </button>
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    className="btn-primary flex-1 inline-flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        승인 중...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        승인
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Approve Step */}
            {currentStep === "approve" && (
              <Card className="card-editorial space-y-6">
                <div className="bg-success bg-opacity-10 border border-success border-opacity-30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-success mb-1">가이드 승인 완료</p>
                      <p className="text-sm text-success text-opacity-80">
                        이제 보호자에게 공유할 수 있습니다.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-lg p-6">
                  <h4 className="h5 mb-4">가이드 미리보기</h4>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">제목</p>
                      <p className="font-semibold">{guideData.title}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">내용</p>
                      <p className="text-sm whitespace-pre-wrap">{guideData.content}</p>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setCurrentStep("ai-review")}
                    className="btn-outline flex-1"
                  >
                    이전
                  </button>
                  <button
                    onClick={handleShare}
                    disabled={loading}
                    className="btn-primary flex-1 inline-flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        공유 링크 생성 중...
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        공유 링크 발급
                      </>
                    )}
                  </button>
                </div>
              </Card>
            )}

            {/* Share Step */}
            {currentStep === "share" && (
              <Card className="card-editorial space-y-6">
                <div className="bg-success bg-opacity-10 border border-success border-opacity-30 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Share2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-success mb-1">공유 링크 생성 완료</p>
                      <p className="text-sm text-success text-opacity-80">
                        보호자가 이 링크를 통해 가이드를 확인할 수 있습니다.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-card border border-border rounded-lg p-6">
                  <p className="text-xs text-muted-foreground mb-2">공유 링크</p>
                  <div className="flex items-center gap-2 bg-muted bg-opacity-50 rounded-lg p-3">
                    <input
                      type="text"
                      value={`${window.location.origin}/g/${guideData.shareToken}`}
                      readOnly
                      className="flex-1 bg-transparent text-sm font-mono focus:outline-none"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${window.location.origin}/g/${guideData.shareToken}`
                        );
                      }}
                      className="btn-outline px-3 py-2 text-sm whitespace-nowrap"
                    >
                      복사
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => (window.location.href = "/patients")}
                  className="btn-primary w-full"
                >
                  환자 관리로 돌아가기
                </button>
              </Card>
            )}
          </div>

          {/* Sidebar - Guide Info */}
          <div>
            <Card className="card-editorial space-y-4 sticky top-6">
              <div>
                <p className="text-xs text-muted-foreground mb-2">상태</p>
                <div className="flex items-center gap-2">
                  {guideData.status === "draft" && <DraftBadge />}
                  {guideData.status === "approved" && (
                    <span className="badge-success">
                      <CheckCircle2 className="w-3 h-3" />
                      승인됨
                    </span>
                  )}
                  {guideData.status === "shared" && (
                    <span className="badge-success">
                      <Share2 className="w-3 h-3" />
                      공유됨
                    </span>
                  )}
                </div>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-xs text-muted-foreground mb-2">진행 상황</p>
                <div className="space-y-2">
                  {steps.map((step) => {
                    const isCompleted = steps.findIndex((s) => s.id === currentStep) > steps.findIndex((s) => s.id === step.id);
                    return (
                      <div
                        key={step.id}
                        className={`flex items-center gap-2 text-xs ${
                          isCompleted ? "text-success" : "text-muted-foreground"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border border-border" />
                        )}
                        {step.label}
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
