import { useEffect, useMemo, useState } from "react";
import { useParams } from "wouter";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle, AlertCircle, HelpCircle, TrendingUp } from "lucide-react";
import { Link } from "wouter";
import { LoadingSkeleton } from "@/components/LoadingSkeleton";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { apiClient, toErrorState } from "@/api/client";
import type { GuideEvent } from "@/api/types";

type EventType = "COMPLETED" | "DIFFICULT" | "QUESTION";

interface TimelineEvent {
  id: string;
  type: EventType;
  timestamp: string;
  note?: string;
  guardianName?: string;
}

export default function EventTimelinePage() {
  const { guideId = "" } = useParams();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState<EventType | "ALL">("ALL");
  const [error, setError] = useState<{ code?: string; message: string } | null>(null);

  const loadEvents = async () => {
    if (!guideId || guideId === "demo") {
      setEvents([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.listGuideEvents(guideId);
      const normalized = data
        .map<TimelineEvent>((event: GuideEvent, index) => ({
          id: event.id || `${guideId}-${index}`,
          type: event.type,
          timestamp: event.createdAt || event.timestamp || new Date().toISOString(),
          note: event.note,
        }))
        .sort(
          (a, b) =>
            new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
      setEvents(normalized);
    } catch (err) {
      setError(toErrorState(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [guideId]);

  const filteredEvents = useMemo(
    () =>
      selectedFilter === "ALL"
        ? events
        : events.filter((event) => event.type === selectedFilter),
    [events, selectedFilter]
  );

  const getEventIcon = (type: EventType) => {
    switch (type) {
      case "COMPLETED":
        return <CheckCircle className="w-5 h-5 text-success" />;
      case "DIFFICULT":
        return <AlertCircle className="w-5 h-5 text-orange-500" />;
      case "QUESTION":
        return <HelpCircle className="w-5 h-5 text-blue-500" />;
    }
  };

  const getEventLabel = (type: EventType) => {
    switch (type) {
      case "COMPLETED":
        return "완료";
      case "DIFFICULT":
        return "어려움";
      case "QUESTION":
        return "질문";
    }
  };

  const getEventColor = (type: EventType) => {
    switch (type) {
      case "COMPLETED":
        return "border-l-4 border-l-success bg-success bg-opacity-5";
      case "DIFFICULT":
        return "border-l-4 border-l-orange-500 bg-orange-500 bg-opacity-5";
      case "QUESTION":
        return "border-l-4 border-l-blue-500 bg-blue-500 bg-opacity-5";
    }
  };

  const stats = {
    completed: events.filter((e) => e.type === "COMPLETED").length,
    difficult: events.filter((e) => e.type === "DIFFICULT").length,
    questions: events.filter((e) => e.type === "QUESTION").length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href={`/patients`}>
            <button className="p-2 hover:bg-secondary/20 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
          </Link>
          <div className="flex-1">
            <h1 className="h2 mb-1">이벤트 타임라인</h1>
            <p className="text-muted-foreground">
              보호자의 활동 기록을 시간순으로 확인합니다. {guideId === "demo" ? "(데모 화면)" : ""}
            </p>
          </div>
        </div>

        {error && (
          <ErrorState code={error.code} message={error.message} onRetry={loadEvents} />
        )}

        {/* Statistics Cards - Premium Design */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="card-editorial p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  완료됨
                </p>
                <p className="text-3xl font-bold text-success">{stats.completed}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-success opacity-20" />
            </div>
          </Card>
          <Card className="card-editorial p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  어려움
                </p>
                <p className="text-3xl font-bold text-orange-500">{stats.difficult}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-orange-500 opacity-20" />
            </div>
          </Card>
          <Card className="card-editorial p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  질문
                </p>
                <p className="text-3xl font-bold text-blue-500">{stats.questions}</p>
              </div>
              <HelpCircle className="w-8 h-8 text-blue-500 opacity-20" />
            </div>
          </Card>
        </div>

        {/* Filter Buttons - Premium Design */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <span className="text-sm font-semibold text-muted-foreground whitespace-nowrap">
            필터:
          </span>
          <Button
            variant={selectedFilter === "ALL" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFilter("ALL")}
            className="whitespace-nowrap"
          >
            모든 이벤트
          </Button>
          <Button
            variant={selectedFilter === "COMPLETED" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFilter("COMPLETED")}
            className="whitespace-nowrap"
          >
            <CheckCircle className="w-4 h-4 mr-1" />
            완료
          </Button>
          <Button
            variant={selectedFilter === "DIFFICULT" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFilter("DIFFICULT")}
            className="whitespace-nowrap"
          >
            <AlertCircle className="w-4 h-4 mr-1" />
            어려움
          </Button>
          <Button
            variant={selectedFilter === "QUESTION" ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedFilter("QUESTION")}
            className="whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 mr-1" />
            질문
          </Button>
        </div>

        {/* Timeline - Premium Design */}
        {loading ? (
          <LoadingSkeleton count={5} variant="card" />
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={TrendingUp}
            title="이벤트가 없습니다"
            description="보호자의 활동 기록이 표시될 예정입니다."
          />
        ) : (
          <div className="space-y-0">
            {filteredEvents.map((event, index) => (
              <div key={event.id} className="relative">
                {/* Timeline Line */}
                {index < filteredEvents.length - 1 && (
                  <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-gradient-to-b from-border to-transparent" />
                )}

                {/* Event Card */}
                <Card
                  className={`card-editorial p-4 mb-4 transition-all hover:shadow-md ${getEventColor(
                    event.type
                  )}`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className="pt-1 flex-shrink-0">{getEventIcon(event.type)}</div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-foreground">
                          {getEventLabel(event.type)}
                        </h4>
                        {event.guardianName && (
                          <span className="text-xs text-muted-foreground">
                            by {event.guardianName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mb-2">
                        {new Date(event.timestamp).toLocaleString("ko-KR")}
                      </p>
                      {event.note && <p className="text-sm text-foreground">{event.note}</p>}
                    </div>

                    {/* Action */}
                    <span className="text-xs text-muted-foreground whitespace-nowrap">#{index + 1}</span>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
