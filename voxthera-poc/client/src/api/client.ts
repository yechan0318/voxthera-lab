import { apiConfig } from "@/config/apiConfig";
import type {
  AIGeneration,
  AiTaskType,
  EventType,
  Guide,
  GuideEvent,
  Patient,
  Session,
  VoiceAnalysis,
} from "./types";

type RequestOptions = {
  method?: "GET" | "POST";
  body?: unknown;
  therapist?: boolean;
};

export class ApiClientError extends Error {
  code: string;
  status?: number;

  constructor(message: string, code = "UNKNOWN_ERROR", status?: number) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.status = status;
  }
}

function getTherapistId() {
  return localStorage.getItem("voxthera-therapist-id") || "therapist-demo";
}

function asRecord(value: unknown) {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function pickObject<T>(payload: unknown, keys: string[]): T {
  const record = asRecord(payload);
  for (const key of keys) {
    const value = record[key];
    if (value && typeof value === "object") return value as T;
  }
  return payload as T;
}

function pickArray<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  const record = asRecord(payload);
  for (const key of keys) {
    const value = record[key];
    if (Array.isArray(value)) return value as T[];
  }
  return [];
}

function normalizePatient(raw: unknown): Patient {
  const item = asRecord(raw);
  const id =
    item.id?.toString() ||
    item.patientId?.toString() ||
    item.patient_id?.toString() ||
    "";
  return {
    id,
    patientId: item.patientId?.toString() || item.patient_id?.toString() || id,
    name: item.name?.toString() || "-",
    age: typeof item.age === "number" ? item.age : undefined,
    notes: item.notes?.toString(),
    createdAt: item.createdAt?.toString() || item.created_at?.toString(),
  };
}

function normalizeGuide(raw: unknown): Guide {
  const item = asRecord(raw);
  return {
    id: item.id?.toString() || item.guideId?.toString() || item.guide_id?.toString() || "",
    title: item.title?.toString() || "제목 없음",
    content: item.content?.toString(),
    steps: Array.isArray(item.steps) ? item.steps.map((step) => step?.toString() || "") : undefined,
    status: (item.status?.toString() as Guide["status"]) || "draft",
    shareToken: item.shareToken?.toString() || item.share_token?.toString(),
    shareUrl: item.shareUrl?.toString() || item.share_url?.toString(),
    createdAt: item.createdAt?.toString() || item.created_at?.toString(),
  };
}

async function parseResponse(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

async function request<T>(path: string, options: RequestOptions = {}) {
  const method = options.method || "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  if (options.therapist !== false) headers["x-therapist-id"] = getTherapistId();

  let response: Response;
  try {
    response = await fetch(`${apiConfig.coreApiBaseUrl}${path}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    throw new ApiClientError(
      error instanceof Error ? error.message : "네트워크 요청 중 오류가 발생했습니다.",
      "NETWORK_ERROR"
    );
  }

  const payload = await parseResponse(response);
  if (!response.ok) {
    const error = asRecord(asRecord(payload).error);
    throw new ApiClientError(
      error.message?.toString() || "요청을 처리하지 못했습니다.",
      error.code?.toString() || `HTTP_${response.status}`,
      response.status
    );
  }

  return payload as T;
}

export function toErrorState(error: unknown) {
  if (error instanceof ApiClientError) {
    return { code: error.code, message: error.message };
  }
  return {
    code: "UNKNOWN_ERROR",
    message: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.",
  };
}

export const apiClient = {
  async listPatients() {
    return pickArray<unknown>(await request("/api/patients"), ["patients", "items", "data"]).map(normalizePatient);
  },
  async createPatient(input: { name: string; age?: number; notes?: string }) {
    return normalizePatient(pickObject(await request("/api/patients", { method: "POST", body: input }), ["patient", "data"]));
  },
  async getPatient(patientId: string) {
    return normalizePatient(pickObject(await request(`/api/patients/${patientId}`), ["patient", "data"]));
  },
  async listSessions(patientId: string) {
    return pickArray<Session>(await request(`/api/patients/${patientId}/sessions`), ["sessions", "items", "data"]);
  },
  async createSession(patientId: string, input: { notes: string }) {
    return pickObject<Session>(await request(`/api/patients/${patientId}/sessions`, { method: "POST", body: input }), ["session", "data"]);
  },
  async listGuides(patientId: string) {
    return pickArray<unknown>(await request(`/api/patients/${patientId}/guides`), ["guides", "items", "data"]).map(normalizeGuide);
  },
  async createGuide(patientId: string, input: { title: string; content: string; steps?: string[] }) {
    return normalizeGuide(pickObject(await request(`/api/patients/${patientId}/guides`, { method: "POST", body: input }), ["guide", "data"]));
  },
  async approveGuide(guideId: string) {
    return normalizeGuide(pickObject(await request(`/api/guides/${guideId}/approve`, { method: "POST" }), ["guide", "data"]));
  },
  async createGuideShareLink(guideId: string) {
    return normalizeGuide(pickObject(await request(`/api/guides/${guideId}/share-link`, { method: "POST" }), ["guide", "data"]));
  },
  async getSharedGuide(shareToken: string) {
    return normalizeGuide(pickObject(await request(`/g/${shareToken}`, { therapist: false }), ["guide", "data"]));
  },
  async createGuardianEvent(shareToken: string, input: { type: EventType; note?: string }) {
    return pickObject<GuideEvent>(await request(`/g/${shareToken}/events`, { method: "POST", body: input, therapist: false }), ["event", "data"]);
  },
  async listGuideEvents(guideId: string) {
    return pickArray<GuideEvent>(await request(`/api/guides/${guideId}/events`), ["events", "items", "data"]);
  },
  async runAiTask(taskType: AiTaskType, input: Record<string, unknown>): Promise<AIGeneration> {
    const endpoints: Record<AiTaskType, string> = {
      "guardian-rewrite": "/api/ai/guardian-rewrite",
      "structure-guide": "/api/ai/structure-guide",
      "risk-check": "/api/ai/risk-check",
      "session-summary": "/api/ai/session-summary",
    };
    const data = asRecord(pickObject(await request(endpoints[taskType], { method: "POST", body: input }), ["generation", "result", "data"]));
    return {
      taskType,
      outputText: data.outputText?.toString() || data.output_text?.toString() || data.text?.toString() || data.content?.toString() || "",
      warnings: Array.isArray(data.warnings) ? data.warnings.map((warning) => warning?.toString() || "") : [],
      status: "draft",
    };
  },
  async createVoiceAnalysis(patientId: string, input: { audioUrl?: string; notes?: string }) {
    return pickObject<VoiceAnalysis>(await request(`/api/patients/${patientId}/voice-analyses`, { method: "POST", body: input }), ["analysis", "voiceAnalysis", "data"]);
  },
  async getVoiceAnalysis(analysisId: string) {
    return pickObject<VoiceAnalysis>(await request(`/api/voice-analyses/${analysisId}`), ["analysis", "voiceAnalysis", "data"]);
  },
};
