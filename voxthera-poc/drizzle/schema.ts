import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  json,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Therapist table - extends users with therapist-specific info
 */
export const therapists = mysqlTable("therapists", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  therapistId: varchar("therapistId", { length: 64 }).notNull().unique(),
  specialization: varchar("specialization", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Therapist = typeof therapists.$inferSelect;
export type InsertTherapist = typeof therapists.$inferInsert;

/**
 * Patient table
 */
export const patients = mysqlTable("patients", {
  id: int("id").autoincrement().primaryKey(),
  patientId: varchar("patientId", { length: 64 }).notNull().unique(),
  therapistId: varchar("therapistId", { length: 64 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  age: int("age"),
  diagnosis: varchar("diagnosis", { length: 255 }),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Patient = typeof patients.$inferSelect;
export type InsertPatient = typeof patients.$inferInsert;

/**
 * Session table
 */
export const sessions = mysqlTable("sessions", {
  id: int("id").autoincrement().primaryKey(),
  sessionId: varchar("sessionId", { length: 64 }).notNull().unique(),
  patientId: varchar("patientId", { length: 64 }).notNull(),
  therapistId: varchar("therapistId", { length: 64 }).notNull(),
  date: timestamp("date").notNull(),
  notes: text("notes").notNull(),
  status: mysqlEnum("status", ["draft", "completed"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Session = typeof sessions.$inferSelect;
export type InsertSession = typeof sessions.$inferInsert;

/**
 * Guide table
 */
export const guides = mysqlTable("guides", {
  id: int("id").autoincrement().primaryKey(),
  guideId: varchar("guideId", { length: 64 }).notNull().unique(),
  patientId: varchar("patientId", { length: 64 }).notNull(),
  therapistId: varchar("therapistId", { length: 64 }).notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content").notNull(),
  steps: json("steps").$type<string[]>(),
  status: mysqlEnum("status", ["draft", "approved", "shared"])
    .default("draft")
    .notNull(),
  shareToken: varchar("shareToken", { length: 128 }).unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  approvedAt: timestamp("approvedAt"),
  sharedAt: timestamp("sharedAt"),
});

export type Guide = typeof guides.$inferSelect;
export type InsertGuide = typeof guides.$inferInsert;

/**
 * AI Result table
 */
export const aiResults = mysqlTable("aiResults", {
  id: int("id").autoincrement().primaryKey(),
  resultId: varchar("resultId", { length: 64 }).notNull().unique(),
  guideId: varchar("guideId", { length: 64 }).notNull(),
  taskType: mysqlEnum("taskType", [
    "guardian-rewrite",
    "structure-guide",
    "risk-check",
    "session-summary",
  ]).notNull(),
  outputText: text("outputText").notNull(),
  warnings: json("warnings").$type<string[]>(),
  status: mysqlEnum("status", ["draft", "approved"]).default("draft").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AIResult = typeof aiResults.$inferSelect;
export type InsertAIResult = typeof aiResults.$inferInsert;

/**
 * Voice Analysis table
 */
export const voiceAnalyses = mysqlTable("voiceAnalyses", {
  id: int("id").autoincrement().primaryKey(),
  analysisId: varchar("analysisId", { length: 64 }).notNull().unique(),
  patientId: varchar("patientId", { length: 64 }).notNull(),
  therapistId: varchar("therapistId", { length: 64 }).notNull(),
  audioUrl: varchar("audioUrl", { length: 512 }),
  transcription: text("transcription"),
  segments: json("segments").$type<
    Array<{ start: number; end: number; text: string }>
  >(),
  status: mysqlEnum("status", ["processing", "completed", "failed"])
    .default("processing")
    .notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VoiceAnalysis = typeof voiceAnalyses.$inferSelect;
export type InsertVoiceAnalysis = typeof voiceAnalyses.$inferInsert;

/**
 * Guardian Event table
 */
export const guardianEvents = mysqlTable("guardianEvents", {
  id: int("id").autoincrement().primaryKey(),
  eventId: varchar("eventId", { length: 64 }).notNull().unique(),
  guideId: varchar("guideId", { length: 64 }).notNull(),
  shareToken: varchar("shareToken", { length: 128 }).notNull(),
  eventType: mysqlEnum("eventType", ["COMPLETED", "DIFFICULT", "QUESTION"])
    .notNull(),
  note: text("note"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type GuardianEvent = typeof guardianEvents.$inferSelect;
export type InsertGuardianEvent = typeof guardianEvents.$inferInsert;
