import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(userId = 1): TrpcContext {
  const user: AuthenticatedUser = {
    id: userId,
    openId: `test-user-${userId}`,
    email: `test${userId}@example.com`,
    name: `Test User ${userId}`,
    loginMethod: "test",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("patients router", () => {
  it("should create a patient", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.patients.create({
      name: "Test Patient",
      age: 30,
      diagnosis: "Test Diagnosis",
      notes: "Test notes",
    });

    expect(result).toHaveProperty("patientId");
    expect(result.patientId).toBeTruthy();
  });

  it("should list patients", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient first
    await caller.patients.create({
      name: "Test Patient 1",
      age: 25,
    });

    const result = await caller.patients.list();

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("should get patient by id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient first
    const created = await caller.patients.create({
      name: "Test Patient 2",
      age: 28,
    });

    const result = await caller.patients.getById({
      patientId: created.patientId,
    });

    expect(result).toBeTruthy();
    expect(result?.name).toBe("Test Patient 2");
    expect(result?.age).toBe(28);
  });
});

describe("sessions router", () => {
  it("should create a session", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient first
    const patient = await caller.patients.create({
      name: "Session Test Patient",
    });

    const result = await caller.sessions.create({
      patientId: patient.patientId,
      date: new Date(),
      notes: "Test session notes",
    });

    expect(result).toHaveProperty("sessionId");
    expect(result.sessionId).toBeTruthy();
  });

  it("should list sessions by patient", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient and session
    const patient = await caller.patients.create({
      name: "Session List Test Patient",
    });

    await caller.sessions.create({
      patientId: patient.patientId,
      date: new Date(),
      notes: "Test session",
    });

    const result = await caller.sessions.listByPatient({
      patientId: patient.patientId,
    });

    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("guides router", () => {
  it("should create a guide", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient first
    const patient = await caller.patients.create({
      name: "Guide Test Patient",
    });

    const result = await caller.guides.create({
      patientId: patient.patientId,
      title: "Test Guide",
      content: "Test guide content",
      steps: ["Step 1", "Step 2"],
    });

    expect(result).toHaveProperty("guideId");
    expect(result.guideId).toBeTruthy();
  });

  it("should approve a guide", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient and guide
    const patient = await caller.patients.create({
      name: "Approve Test Patient",
    });

    const guide = await caller.guides.create({
      patientId: patient.patientId,
      title: "Test Guide",
      content: "Test content",
    });

    const result = await caller.guides.approve({
      guideId: guide.guideId,
    });

    expect(result).toEqual({ success: true });
  });

  it("should share a guide", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient and guide
    const patient = await caller.patients.create({
      name: "Share Test Patient",
    });

    const guide = await caller.guides.create({
      patientId: patient.patientId,
      title: "Test Guide",
      content: "Test content",
    });

    // Approve first
    await caller.guides.approve({
      guideId: guide.guideId,
    });

    const result = await caller.guides.share({
      guideId: guide.guideId,
    });

    expect(result).toHaveProperty("shareToken");
    expect(result.shareToken).toBeTruthy();
  });
});

describe("voice analyses router", () => {
  it("should create a voice analysis", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient first
    const patient = await caller.patients.create({
      name: "Voice Test Patient",
    });

    const result = await caller.voiceAnalyses.create({
      patientId: patient.patientId,
      audioUrl: "https://example.com/audio.mp3",
    });

    expect(result).toHaveProperty("analysisId");
    expect(result.analysisId).toBeTruthy();
  });

  it("should get voice analysis by id", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient and analysis
    const patient = await caller.patients.create({
      name: "Voice Get Test Patient",
    });

    const created = await caller.voiceAnalyses.create({
      patientId: patient.patientId,
    });

    const result = await caller.voiceAnalyses.getById({
      analysisId: created.analysisId,
    });

    expect(result).toBeTruthy();
    expect(result?.analysisId).toBe(created.analysisId);
  });
});

describe("guardian events router", () => {
  it("should create a guardian event", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create a patient and guide
    const patient = await caller.patients.create({
      name: "Event Test Patient",
    });

    const guide = await caller.guides.create({
      patientId: patient.patientId,
      title: "Test Guide",
      content: "Test content",
    });

    // Approve and share
    await caller.guides.approve({
      guideId: guide.guideId,
    });

    const shareResult = await caller.guides.share({
      guideId: guide.guideId,
    });

    const result = await caller.guardianEvents.create({
      shareToken: shareResult.shareToken,
      eventType: "COMPLETED",
      note: "Test event",
    });

    expect(result).toHaveProperty("eventId");
    expect(result.eventId).toBeTruthy();
  });
});

describe("dashboard router", () => {
  it("should get dashboard summary", async () => {
    const ctx = createAuthContext();
    const caller = appRouter.createCaller(ctx);

    // Create some patients
    await caller.patients.create({
      name: "Dashboard Test Patient 1",
    });

    await caller.patients.create({
      name: "Dashboard Test Patient 2",
    });

    const result = await caller.dashboard.summary();

    expect(result).toHaveProperty("totalPatients");
    expect(result).toHaveProperty("recentPatients");
    expect(result).toHaveProperty("recentEvents");
    expect(result.totalPatients).toBeGreaterThanOrEqual(2);
  });
});
