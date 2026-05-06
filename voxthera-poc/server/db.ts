import { eq, and, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  patients,
  sessions,
  guides,
  aiResults,
  voiceAnalyses,
  guardianEvents,
  therapists,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { nanoid } from "nanoid";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Patient queries
export async function createPatient(
  therapistId: string,
  data: { name: string; age?: number; diagnosis?: string; notes?: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const patientId = nanoid();
  await db.insert(patients).values({
    patientId,
    therapistId,
    name: data.name,
    age: data.age,
    diagnosis: data.diagnosis,
    notes: data.notes,
  });

  return patientId;
}

export async function getPatients(therapistId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(patients)
    .where(eq(patients.therapistId, therapistId))
    .orderBy(desc(patients.createdAt));
}

export async function getPatientById(patientId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(patients)
    .where(eq(patients.patientId, patientId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Session queries
export async function createSession(
  patientId: string,
  therapistId: string,
  data: { date: Date; notes: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const sessionId = nanoid();
  await db.insert(sessions).values({
    sessionId,
    patientId,
    therapistId,
    date: data.date,
    notes: data.notes,
  });

  return sessionId;
}

export async function getSessionsByPatient(patientId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(sessions)
    .where(eq(sessions.patientId, patientId))
    .orderBy(desc(sessions.date));
}

export async function getSessionById(sessionId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(sessions)
    .where(eq(sessions.sessionId, sessionId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Guide queries
export async function createGuide(
  patientId: string,
  therapistId: string,
  data: { title: string; content: string; steps?: string[] }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const guideId = nanoid();
  await db.insert(guides).values({
    guideId,
    patientId,
    therapistId,
    title: data.title,
    content: data.content,
    steps: data.steps,
  });

  return guideId;
}

export async function getGuidesByPatient(patientId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(guides)
    .where(eq(guides.patientId, patientId))
    .orderBy(desc(guides.createdAt));
}

export async function getGuideById(guideId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(guides)
    .where(eq(guides.guideId, guideId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getGuideByShareToken(shareToken: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(guides)
    .where(eq(guides.shareToken, shareToken))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function approveGuide(guideId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(guides)
    .set({ status: "approved", approvedAt: new Date() })
    .where(eq(guides.guideId, guideId));
}

export async function shareGuide(guideId: string, shareToken: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(guides)
    .set({ status: "shared", shareToken, sharedAt: new Date() })
    .where(eq(guides.guideId, guideId));
}

// AI Result queries
export async function createAIResult(
  guideId: string,
  data: {
    taskType: "guardian-rewrite" | "structure-guide" | "risk-check" | "session-summary";
    outputText: string;
    warnings?: string[];
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const resultId = nanoid();
  await db.insert(aiResults).values({
    resultId,
    guideId,
    taskType: data.taskType,
    outputText: data.outputText,
    warnings: data.warnings,
  });

  return resultId;
}

export async function getAIResultsByGuide(guideId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(aiResults)
    .where(eq(aiResults.guideId, guideId))
    .orderBy(desc(aiResults.createdAt));
}

// Voice Analysis queries
export async function createVoiceAnalysis(
  patientId: string,
  therapistId: string,
  audioUrl?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const analysisId = nanoid();
  await db.insert(voiceAnalyses).values({
    analysisId,
    patientId,
    therapistId,
    audioUrl,
  });

  return analysisId;
}

export async function getVoiceAnalysisById(analysisId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db
    .select()
    .from(voiceAnalyses)
    .where(eq(voiceAnalyses.analysisId, analysisId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function updateVoiceAnalysis(
  analysisId: string,
  data: {
    transcription?: string;
    segments?: Array<{ start: number; end: number; text: string }>;
    status?: "processing" | "completed" | "failed";
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(voiceAnalyses)
    .set({
      transcription: data.transcription,
      segments: data.segments,
      status: data.status,
    })
    .where(eq(voiceAnalyses.analysisId, analysisId));
}

// Guardian Event queries
export async function createGuardianEvent(
  guideId: string,
  shareToken: string,
  data: { eventType: "COMPLETED" | "DIFFICULT" | "QUESTION"; note?: string }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const eventId = nanoid();
  await db.insert(guardianEvents).values({
    eventId,
    guideId,
    shareToken,
    eventType: data.eventType,
    note: data.note,
  });

  return eventId;
}

export async function getGuardianEventsByGuide(guideId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db
    .select()
    .from(guardianEvents)
    .where(eq(guardianEvents.guideId, guideId))
    .orderBy(desc(guardianEvents.createdAt));
}

export async function getRecentEvents(therapistId: string, limit = 5) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get recent events for therapist's patients
  const patientList = await db
    .select({ patientId: patients.patientId })
    .from(patients)
    .where(eq(patients.therapistId, therapistId));

  if (patientList.length === 0) return [];

  const patientIds = patientList.map((p) => p.patientId);
  const guideList = await db
    .select({ guideId: guides.guideId })
    .from(guides)
    .where(and(...patientIds.map((id) => eq(guides.patientId, id))));

  if (guideList.length === 0) return [];

  const guideIds = guideList.map((g) => g.guideId);
  return await db
    .select()
    .from(guardianEvents)
    .where(and(...guideIds.map((id) => eq(guardianEvents.guideId, id))))
    .orderBy(desc(guardianEvents.createdAt))
    .limit(limit);
}
