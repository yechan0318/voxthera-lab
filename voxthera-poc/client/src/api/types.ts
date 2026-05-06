export type EventType = "COMPLETED" | "DIFFICULT" | "QUESTION";
export type GuideStatus = "draft" | "approved" | "shared";
export type AiTaskType =
  | "guardian-rewrite"
  | "structure-guide"
  | "risk-check"
  | "session-summary";

export type Patient = {
  id: string;
  patientId: string;
  name: string;
  age?: number;
  notes?: string;
  createdAt?: string;
};

export type Session = {
  id: string;
  notes?: string;
  summary?: string;
  status?: "draft" | "completed";
  createdAt?: string;
  date?: string;
};

export type Guide = {
  id: string;
  title: string;
  content?: string;
  steps?: string[];
  status: GuideStatus;
  shareToken?: string;
  shareUrl?: string;
  createdAt?: string;
};

export type GuideEvent = {
  id?: string;
  type: EventType;
  note?: string;
  timestamp?: string;
  createdAt?: string;
};

export type AIGeneration = {
  taskType: AiTaskType;
  outputText: string;
  warnings: string[];
  status: "draft";
};

export type VoiceAnalysis = {
  id: string;
  status: "processing" | "completed" | "failed";
  transcription?: string;
  transcript?: string;
  segments?: Array<{ start?: number; end?: number; text: string }>;
  createdAt?: string;
};
