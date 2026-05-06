import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import {
  createPatient,
  getPatients,
  getPatientById,
  createSession,
  getSessionsByPatient,
  getSessionById,
  createGuide,
  getGuidesByPatient,
  getGuideById,
  getGuideByShareToken,
  approveGuide,
  shareGuide,
  createAIResult,
  getAIResultsByGuide,
  createVoiceAnalysis,
  getVoiceAnalysisById,
  updateVoiceAnalysis,
  createGuardianEvent,
  getGuardianEventsByGuide,
  getRecentEvents,
} from "./db";
import { nanoid } from "nanoid";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Patient procedures
  patients: router({
    create: protectedProcedure
      .input(
        z.object({
          name: z.string().min(1),
          age: z.number().optional(),
          diagnosis: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const therapistId = ctx.user?.id.toString() || "default";
        const patientId = await createPatient(therapistId, input);
        return { patientId };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      const therapistId = ctx.user?.id.toString() || "default";
      return await getPatients(therapistId);
    }),

    getById: protectedProcedure
      .input(z.object({ patientId: z.string() }))
      .query(async ({ input }) => {
        return await getPatientById(input.patientId);
      }),
  }),

  // Session procedures
  sessions: router({
    create: protectedProcedure
      .input(
        z.object({
          patientId: z.string(),
          date: z.date(),
          notes: z.string().min(1),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const therapistId = ctx.user?.id.toString() || "default";
        const sessionId = await createSession(input.patientId, therapistId, {
          date: input.date,
          notes: input.notes,
        });
        return { sessionId };
      }),

    listByPatient: protectedProcedure
      .input(z.object({ patientId: z.string() }))
      .query(async ({ input }) => {
        return await getSessionsByPatient(input.patientId);
      }),

    getById: protectedProcedure
      .input(z.object({ sessionId: z.string() }))
      .query(async ({ input }) => {
        return await getSessionById(input.sessionId);
      }),
  }),

  // Guide procedures
  guides: router({
    create: protectedProcedure
      .input(
        z.object({
          patientId: z.string(),
          title: z.string().min(1),
          content: z.string().min(1),
          steps: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const therapistId = ctx.user?.id.toString() || "default";
        const guideId = await createGuide(input.patientId, therapistId, {
          title: input.title,
          content: input.content,
          steps: input.steps,
        });
        return { guideId };
      }),

    listByPatient: protectedProcedure
      .input(z.object({ patientId: z.string() }))
      .query(async ({ input }) => {
        return await getGuidesByPatient(input.patientId);
      }),

    getById: protectedProcedure
      .input(z.object({ guideId: z.string() }))
      .query(async ({ input }) => {
        return await getGuideById(input.guideId);
      }),

    getByShareToken: publicProcedure
      .input(z.object({ shareToken: z.string() }))
      .query(async ({ input }) => {
        return await getGuideByShareToken(input.shareToken);
      }),

    approve: protectedProcedure
      .input(z.object({ guideId: z.string() }))
      .mutation(async ({ input }) => {
        await approveGuide(input.guideId);
        return { success: true };
      }),

    share: protectedProcedure
      .input(z.object({ guideId: z.string() }))
      .mutation(async ({ input }) => {
        const shareToken = nanoid(32);
        await shareGuide(input.guideId, shareToken);
        return { shareToken };
      }),
  }),

  // AI Result procedures
  aiResults: router({
    create: protectedProcedure
      .input(
        z.object({
          guideId: z.string(),
          taskType: z.enum([
            "guardian-rewrite",
            "structure-guide",
            "risk-check",
            "session-summary",
          ]),
          outputText: z.string(),
          warnings: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const resultId = await createAIResult(input.guideId, {
          taskType: input.taskType,
          outputText: input.outputText,
          warnings: input.warnings,
        });
        return { resultId };
      }),

    listByGuide: protectedProcedure
      .input(z.object({ guideId: z.string() }))
      .query(async ({ input }) => {
        return await getAIResultsByGuide(input.guideId);
      }),
  }),

  // Voice Analysis procedures
  voiceAnalyses: router({
    create: protectedProcedure
      .input(
        z.object({
          patientId: z.string(),
          audioUrl: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const therapistId = ctx.user?.id.toString() || "default";
        const analysisId = await createVoiceAnalysis(
          input.patientId,
          therapistId,
          input.audioUrl
        );
        return { analysisId };
      }),

    getById: protectedProcedure
      .input(z.object({ analysisId: z.string() }))
      .query(async ({ input }) => {
        return await getVoiceAnalysisById(input.analysisId);
      }),

    update: protectedProcedure
      .input(
        z.object({
          analysisId: z.string(),
          transcription: z.string().optional(),
          segments: z
            .array(
              z.object({
                start: z.number(),
                end: z.number(),
                text: z.string(),
              })
            )
            .optional(),
          status: z.enum(["processing", "completed", "failed"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        await updateVoiceAnalysis(input.analysisId, {
          transcription: input.transcription,
          segments: input.segments,
          status: input.status,
        });
        return { success: true };
      }),
  }),

  // Guardian Event procedures
  guardianEvents: router({
    create: publicProcedure
      .input(
        z.object({
          shareToken: z.string(),
          eventType: z.enum(["COMPLETED", "DIFFICULT", "QUESTION"]),
          note: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        // Get guide by share token to get guideId
        const guide = await getGuideByShareToken(input.shareToken);
        if (!guide) {
          throw new Error("Invalid share token");
        }

        const eventId = await createGuardianEvent(guide.guideId, input.shareToken, {
          eventType: input.eventType,
          note: input.note,
        });
        return { eventId };
      }),

    listByGuide: protectedProcedure
      .input(z.object({ guideId: z.string() }))
      .query(async ({ input }) => {
        return await getGuardianEventsByGuide(input.guideId);
      }),

    recentByTherapist: protectedProcedure.query(async ({ ctx }) => {
      const therapistId = ctx.user?.id.toString() || "default";
      return await getRecentEvents(therapistId, 5);
    }),
  }),

  // Dashboard procedures
  dashboard: router({
    summary: protectedProcedure.query(async ({ ctx }) => {
      const therapistId = ctx.user?.id.toString() || "default";
      const patientList = await getPatients(therapistId);
      const recentEvents = await getRecentEvents(therapistId, 5);

      return {
        totalPatients: patientList.length,
        recentPatients: patientList.slice(0, 5),
        recentEvents,
      };
    }),
  }),
});

export type AppRouter = typeof appRouter;
