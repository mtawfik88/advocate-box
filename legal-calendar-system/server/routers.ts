import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";
import { aiRouter } from "./routes/ai";
import { stripeRouter } from "./routes/stripe";
import { subscriptionStatusRouter } from "./routes/subscriptionStatus";
import { checkCaseLimit } from "./middleware/subscription";

/**
 * Middleware to ensure user belongs to a firm
 */
const firmProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.user.firmId) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "User must belong to a firm",
    });
  }
  return next({
    ctx: {
      ...ctx,
      firmId: ctx.user.firmId,
    },
  });
});

export const appRouter = router({
  system: systemRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  firm: router({
    // Get current user's firm details
    get: firmProcedure.query(async ({ ctx }) => {
      return await db.getFirm(ctx.firmId);
    }),

    // Update firm settings (customization)
    update: firmProcedure
      .input(
        z.object({
          name: z.string().optional(),
          logo: z.string().optional(),
          primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
          secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
          timezone: z.string().optional(),
          reminderAdvanceNoticeDays: z.number().int().min(1).max(90).optional(),
          address: z.string().optional(),
          phone: z.string().optional(),
          email: z.string().email().optional(),
          licenseNumber: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await db.updateFirm(ctx.firmId, input);
        return { success: true };
      }),
  }),

  cases: router({
    // List all cases for the firm
    list: firmProcedure
      .input(
        z.object({
          status: z.enum(["active", "pending", "closed", "archived", "appeal", "decided", "suspended", "cassation", "canceled"]).optional(),
          assignedTo: z.string().optional(),
          limit: z.number().min(1).max(10000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getCases(ctx.firmId, input);
      }),

    // Get single case details
    get: firmProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ ctx, input }) => {
        const caseData = await db.getCase(input.id);
        if (!caseData || caseData.firmId !== ctx.firmId) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Case not found" });
        }
        return caseData;
      }),

    // Create new case
    create: firmProcedure
      .input(
        z.object({
          caseNumber: z.string().optional(),
          caseYear: z.number().int().min(1900).max(2100).optional(),
          title: z.string(),
          description: z.string().optional(),
          caseType: z.enum(["civil", "criminal", "commercial", "family", "labor", "administrative", "appeal", "civil_appeal", "commercial_appeal", "criminal_appeal", "personal_status_appeal", "labor_appeal", "administrative_appeal", "execution_appeal", "cassation_appeal", "discrimination_appeal", "civil_cassation", "commercial_cassation", "criminal_cassation", "commercial_arbitration", "arbitration_execution", "arbitration_annulment", "payment_order", "travel_ban", "other"]),
          customCaseType: z.string().optional(),
          claimAmount: z.number().optional(),
          currency: z.string().optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          status: z.enum(["active", "pending", "closed", "archived", "appeal", "decided", "suspended", "cassation", "canceled"]).default("active"),
          caseStage: z.enum(["under_preparation", "first_instance", "appeal", "execution", "cassation", "other"]).default("under_preparation"),
          customCaseStage: z.string().optional(),
          relatedCaseGroupId: z.string().optional(),
          clientId: z.string(),
          clientName: z.string(),
          clientType: z.enum(["individual", "company", "government", "organization"]).optional(),
          clientPhone: z.string().optional(),
          clientEmail: z.string().email().optional(),
          clientAddress: z.string().optional(),
          clientCapacity: z.string().optional(),
          additionalClients: z.array(z.object({
            name: z.string(),
            capacity: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().email().or(z.literal('')).optional(),
            address: z.string().optional(),
          })).optional(),
          opposingParty: z.string().optional(),
          opposingPartyCapacity: z.string().optional(),
          opposingPartyPhone: z.string().optional(),
          opposingPartyEmail: z.string().email().or(z.literal('')).optional(),
          opposingPartyAddress: z.string().optional(),
          additionalParties: z.array(z.object({
            name: z.string(),
            capacity: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().email().or(z.literal('')).optional(),
            address: z.string().optional(),
          })).optional(),
          poaExpiryDate: z.date().optional(),
          court: z.string().optional(),
          judge: z.string().optional(),
          filingDate: z.date().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        // Check case limit based on subscription
        await checkCaseLimit(ctx.user.id, ctx.firmId);
        
        console.log('[CASE CREATE] relatedCaseGroupId:', input.relatedCaseGroupId);
        const caseId = await db.createCase({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        console.log('[CASE CREATED] ID:', caseId, 'with groupId:', input.relatedCaseGroupId);
        return { id: caseId };
      }),

    // Update case
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          caseYear: z.number().int().min(1900).max(2100).optional(),
          title: z.string().optional(),
          description: z.string().optional(),
          caseType: z.enum(["civil", "criminal", "commercial", "family", "labor", "administrative", "appeal", "civil_appeal", "commercial_appeal", "criminal_appeal", "personal_status_appeal", "labor_appeal", "administrative_appeal", "execution_appeal", "cassation_appeal", "discrimination_appeal", "civil_cassation", "commercial_cassation", "criminal_cassation", "commercial_arbitration", "arbitration_execution", "arbitration_annulment", "payment_order", "travel_ban", "other"]).optional(),
          customCaseType: z.string().optional(),
          claimAmount: z.number().optional(),
          currency: z.string().optional(),
          collectedAmount: z.number().optional(),
          status: z.enum(["active", "pending", "closed", "archived", "appeal", "decided", "suspended", "cassation", "canceled"]).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          caseStage: z.enum(["under_preparation", "first_instance", "appeal", "execution", "cassation", "other"]).optional(),
          customCaseStage: z.string().optional(),
          relatedCaseGroupId: z.string().optional(),
          clientName: z.string().optional(),
          clientType: z.enum(["individual", "company", "government", "organization"]).optional(),
          clientPhone: z.string().optional(),
          clientEmail: z.string().email().optional(),
          clientAddress: z.string().optional(),
          clientCapacity: z.string().optional(),
          additionalClients: z.array(z.object({
            name: z.string(),
            capacity: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().email().or(z.literal('')).optional(),
            address: z.string().optional(),
          })).optional(),
          opposingParty: z.string().optional(),
          opposingPartyCapacity: z.string().optional(),
          opposingPartyPhone: z.string().optional(),
          opposingPartyEmail: z.string().email().or(z.literal('')).optional(),
          opposingPartyAddress: z.string().optional(),
          poaDocumentId: z.string().optional(),
          poaExpiryDate: z.date().optional(),
          court: z.string().optional(),
          judge: z.string().optional(),
          filingDate: z.date().optional(),
          closedDate: z.date().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...updates } = input;
        console.log('[CASE UPDATE] ID:', id, 'relatedCaseGroupId:', updates.relatedCaseGroupId, 'caseStage:', updates.caseStage);
        await db.updateCase(id, ctx.firmId, ctx.user.id, updates);
        
        // If caseStage is being updated and case has relatedCaseGroupId, sync all related cases
        if (updates.caseStage) {
          console.log('[SYNC CHECK] Stage is being updated');
          const currentCase = await db.getCase(id);
          console.log('[SYNC CHECK] Current case groupId:', currentCase?.relatedCaseGroupId);
          if (currentCase?.relatedCaseGroupId) {
            console.log('[SYNC] Found group ID, fetching related cases');
            // Get all cases in the same group
            const relatedCases = await db.getCases(ctx.firmId);
            const casesToSync = relatedCases.filter(
              c => c.relatedCaseGroupId === currentCase.relatedCaseGroupId && c.id !== id
            );
            console.log('[SYNC] Found', casesToSync.length, 'related cases to sync');
            
            // Update all related cases with the same stage
            for (const relatedCase of casesToSync) {
              console.log('[SYNC] Updating case', relatedCase.id, 'to stage', updates.caseStage);
              await db.updateCase(relatedCase.id, ctx.firmId, ctx.user.id, {
                caseStage: updates.caseStage,
                customCaseStage: updates.customCaseStage,
              });
            }
          }
        }
        
        // Auto-create POA expiry reminder if POA expiry date is set
        if (updates.poaExpiryDate) {
          const caseData = await db.getCase(id);
          if (caseData) {
            await db.createDocumentExpiryReminder(
              caseData.clientId || '',
              ctx.firmId,
              'Power of Attorney (POA)',
              updates.poaExpiryDate,
              caseData.clientName
            );
          }
        }
        
        return { success: true };
      }),

    // Get case history
    history: firmProcedure
      .input(z.object({ caseId: z.string() }))
      .query(async ({ ctx, input }) => {
        const caseData = await db.getCase(input.caseId);
        if (!caseData || caseData.firmId !== ctx.firmId) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Case not found" });
        }
        return await db.getCaseHistory(input.caseId);
      }),

    // Get related cases (parent, siblings, and children)
    relatedCases: firmProcedure
      .input(z.object({ caseId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getRelatedCases(ctx.firmId, input.caseId);
      }),

    // Create linked case (appeal, execution, cassation, etc.)
    createLinked: firmProcedure
      .input(
        z.object({
          parentCaseId: z.string(),
          relationshipType: z.enum(["appeal", "execution", "cassation", "related", "counterclaim"]),
          caseNumber: z.string().optional(),
          caseYear: z.number().int().min(1900).max(2100).optional(),
          title: z.string(),
          description: z.string().optional(),
          caseType: z.enum(["civil", "criminal", "commercial", "family", "labor", "administrative", "appeal", "civil_appeal", "commercial_appeal", "criminal_appeal", "personal_status_appeal", "labor_appeal", "administrative_appeal", "execution_appeal", "cassation_appeal", "discrimination_appeal", "civil_cassation", "commercial_cassation", "criminal_cassation", "commercial_arbitration", "arbitration_execution", "arbitration_annulment", "payment_order", "travel_ban", "other"]),
          customCaseType: z.string().optional(),
          claimAmount: z.number().optional(),
          currency: z.string().optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          // Allow overriding inherited fields
          clientName: z.string().optional(),
          clientType: z.enum(["individual", "company", "government", "organization"]).optional(),
          clientPhone: z.string().optional(),
          clientEmail: z.string().email().optional(),
          clientAddress: z.string().optional(),
          clientCapacity: z.string().optional(),
          additionalClients: z.array(z.object({
            name: z.string(),
            capacity: z.string().optional(),
            phone: z.string().optional(),
            email: z.string().email().or(z.literal('')).optional(),
            address: z.string().optional(),
          })).optional(),
          opposingParty: z.string().optional(),
          opposingPartyCapacity: z.string().optional(),
          opposingPartyPhone: z.string().optional(),
          opposingPartyEmail: z.string().email().or(z.literal('')).optional(),
          opposingPartyAddress: z.string().optional(),
          // Additional parties (JSON array of party objects)
          additionalParties: z.string().optional(),
          court: z.string().optional(),
          judge: z.string().optional(),
          filingDate: z.date().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const caseId = await db.createLinkedCase({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { id: caseId };
      }),

    // Link two cases together for stage synchronization
    linkCases: firmProcedure
      .input(z.object({
        caseId1: z.string(),
        caseId2: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { caseId1, caseId2 } = input;
        
        // Get both cases
        const case1 = await db.getCase(caseId1);
        const case2 = await db.getCase(caseId2);
        
        if (!case1 || !case2) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'One or both cases not found' });
        }
        
        // Generate a new group ID or use existing one
        const groupId = case1.relatedCaseGroupId || case2.relatedCaseGroupId || crypto.randomUUID();
        
        console.log('[LINK CASES] Linking cases', caseId1, 'and', caseId2, 'with groupId:', groupId);
        
        // Update both cases with the same group ID
        await db.updateCase(caseId1, ctx.firmId, ctx.user.id, { relatedCaseGroupId: groupId });
        await db.updateCase(caseId2, ctx.firmId, ctx.user.id, { relatedCaseGroupId: groupId });
        
        // If either case already had a group, update all cases in that group
        if (case1.relatedCaseGroupId || case2.relatedCaseGroupId) {
          const allCases = await db.getCases(ctx.firmId);
          const casesToUpdate = allCases.filter(
            c => (c.relatedCaseGroupId === case1.relatedCaseGroupId || c.relatedCaseGroupId === case2.relatedCaseGroupId) 
                 && c.id !== caseId1 && c.id !== caseId2
          );
          
          for (const caseToUpdate of casesToUpdate) {
            await db.updateCase(caseToUpdate.id, ctx.firmId, ctx.user.id, { relatedCaseGroupId: groupId });
          }
        }
        
        return { success: true, groupId };
      }),
  }),

  events: router({
    // List events for the firm
    list: firmProcedure
      .input(
        z.object({
          caseId: z.string().optional(),
          startDate: z.date().optional(),
          endDate: z.date().optional(),
          eventType: z.enum(["hearing", "meeting", "deadline", "filing", "consultation", "appeal", "other"]).optional(),
          status: z.enum(["scheduled", "completed", "cancelled", "rescheduled"]).optional(),
          limit: z.number().min(1).max(10000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getEvents(ctx.firmId, input);
      }),

    // Get single event
    get: firmProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ ctx, input }) => {
        const event = await db.getEvent(input.id);
        if (!event || event.firmId !== ctx.firmId) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Event not found" });
        }
        return event;
      }),

    // Create event
    create: firmProcedure
      .input(
        z.object({
          caseId: z.string().optional(),
          title: z.string(),
          description: z.string().optional(),
          eventType: z.enum(["hearing", "meeting", "deadline", "filing", "consultation", "appeal", "other"]),
          location: z.string().optional(),
          meetingLink: z.string().optional(),
          startTime: z.date(),
          endTime: z.date().optional(),
          allDay: z.boolean().default(false),
          reminderMinutes: z.number().default(60),
          attendees: z.string().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const eventId = await db.createEvent({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { id: eventId };
      }),

    // Update event
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          title: z.string().optional(),
          description: z.string().optional(),
          eventType: z.enum(["hearing", "meeting", "deadline", "filing", "consultation", "appeal", "other"]).optional(),
          location: z.string().optional(),
          meetingLink: z.string().optional(),
          startTime: z.date().optional(),
          endTime: z.date().optional(),
          allDay: z.boolean().optional(),
          reminderMinutes: z.number().optional(),
          status: z.enum(["scheduled", "completed", "cancelled", "rescheduled"]).optional(),
          attendees: z.string().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...updates } = input;
        await db.updateEvent(id, ctx.firmId, updates);
        return { success: true };
      }),

    // Delete event
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteEvent(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  notes: router({
    // List notes for a case with filtering
    list: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          category: z.enum(["general", "strategy", "research", "client_communication", "court_notes", "evidence", "witness_interview", "legal_analysis", "meeting_notes", "todo"]).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          isPinned: z.boolean().optional(),
          search: z.string().optional(),
          limit: z.number().min(1).max(10000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getNotes(ctx.firmId, input.caseId, ctx.user.id, input);
      }),

    // Create note with full features
    create: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          title: z.string().optional(),
          content: z.string(),
          category: z.enum(["general", "strategy", "research", "client_communication", "court_notes", "evidence", "witness_interview", "legal_analysis", "meeting_notes", "todo"]).default("general"),
          tags: z.array(z.string()).optional(),
          color: z.string().optional(),
          isPinned: z.boolean().default(false),
          isPrivate: z.boolean().default(false),
          linkedEventId: z.string().optional(),
          attachments: z.string().optional(),
          checklist: z.array(z.object({ text: z.string(), checked: z.boolean() })).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          reminderDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const noteId = await db.createNote({
          ...input,
          tags: input.tags ? JSON.stringify(input.tags) : null,
          attachments: input.attachments || null,
          checklist: input.checklist ? JSON.stringify(input.checklist) : null,
          reminderDate: input.reminderDate || null,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { id: noteId };
      }),

    // Update note
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          title: z.string().optional(),
          content: z.string().optional(),
          category: z.enum(["general", "strategy", "research", "client_communication", "court_notes", "evidence", "witness_interview", "legal_analysis", "meeting_notes", "todo"]).optional(),
          tags: z.array(z.string()).optional(),
          color: z.string().optional(),
          isPinned: z.boolean().optional(),
          isPrivate: z.boolean().optional(),
          linkedEventId: z.string().optional(),
          attachments: z.string().optional(),
          checklist: z.array(z.object({ text: z.string(), checked: z.boolean() })).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          reminderDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, tags, attachments, checklist, ...updates } = input;
        const processedUpdates = {
          ...updates,
          tags: tags ? JSON.stringify(tags) : undefined,
          attachments: attachments ? JSON.stringify(attachments) : undefined,
          checklist: checklist ? JSON.stringify(checklist) : undefined,
        };
        await db.updateNote(id, ctx.firmId, ctx.user.id, processedUpdates);
        return { success: true };
      }),

    // Toggle pin status
    togglePin: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.toggleNotePin(input.id, ctx.firmId, ctx.user.id);
        return { success: true };
      }),

    // Delete note
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteNote(input.id, ctx.firmId, ctx.user.id);
        return { success: true };
      }),

    // Get notes with upcoming reminders
    getUpcomingReminders: firmProcedure.query(async ({ ctx }) => {
      return await db.getNotesWithReminders(ctx.firmId);
    }),
  }),

  documents: router({
    // Get all expiring documents (client + case documents)
    getExpiring: firmProcedure
      .input(
        z.object({
          daysAhead: z.number().min(1).max(365).default(30),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getExpiringDocuments(ctx.firmId, input.daysAhead);
      }),

    // List documents for a case
    list: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          documentType: z.enum(["memorandum", "document", "notification", "expert_report", "other"]).optional(),
          limit: z.number().min(1).max(10000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getDocuments(ctx.firmId, input.caseId, input);
      }),

    // Create document metadata (after S3 upload)
    create: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          title: z.string(),
          description: z.string().optional(),
          fileSize: z.number(),
          mimeType: z.string(),
          fileUrl: z.string(),
          documentType: z.enum(["memorandum", "document", "notification", "expert_report", "other"]).default("other"),
          documentDate: z.string().optional(), // Date on the document
        })
      )
      .mutation(async ({ ctx, input }) => {
        const docId = await db.createDocument({
          ...input,
          firmId: ctx.firmId,
          uploadedBy: ctx.user.id,
        });
        return { id: docId };
      }),

    // Update document metadata
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          title: z.string().optional(),
          description: z.string().optional(),
          documentDate: z.string().optional(),
          fileUrl: z.string().optional(), // For file replacement
          fileSize: z.number().optional(),
          mimeType: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await db.updateDocument(input.id, ctx.firmId, {
          title: input.title,
          description: input.description,
          documentDate: input.documentDate,
          fileUrl: input.fileUrl,
          fileSize: input.fileSize,
          mimeType: input.mimeType,
        });
        return { success: true };
      }),

    // Delete document
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteDocument(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  caseUpdates: router({
    // List case updates
    list: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          limit: z.number().min(1).max(10000).default(100),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getCaseUpdates(ctx.firmId, input.caseId, input);
      }),

    // Create case update
    create: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          updateType: z.enum([
            "hearing_scheduled",
            "hearing_result",
            "status_change",
            "judgment",
            "settlement",
            "appeal_filed",
            "document_filed",
            "payment_received",
            "deadline_approaching",
            "other"
          ]),
          title: z.string(),
          description: z.string(),
          outcome: z.string().optional(),
          nextSteps: z.string().optional(),
          hearingDate: z.string().optional(), // ISO string for hearing date
          judgmentDate: z.string().optional(), // ISO string for judgment date
          appealPeriodDays: z.string().optional(), // Appeal period in days
          customAppealPeriod: z.string().optional(), // Custom appeal period
          relatedEventId: z.string().optional(),
          relatedDocumentId: z.string().optional(),
          isImportant: z.boolean().default(false),
        })
      )
      .mutation(async ({ ctx, input }) => {
        let relatedEventId = input.relatedEventId;
        
        // Handle hearing_scheduled: create calendar event and update case nextHearingDate
        if (input.updateType === 'hearing_scheduled' && input.hearingDate) {
          const hearingDate = new Date(input.hearingDate);
          const caseData = await db.getCase(input.caseId);
          
          if (caseData) {
            // Create calendar event for the hearing
            const eventId = await db.createEvent({
              firmId: ctx.firmId,
              caseId: input.caseId,
              title: `Hearing: ${caseData.title}`,
              description: input.description,
              eventType: 'hearing',
              startTime: hearingDate,
              endTime: new Date(hearingDate.getTime() + 2 * 60 * 60 * 1000), // 2 hours duration
              location: caseData.court || '',
              createdBy: ctx.user.id,
            });
            relatedEventId = eventId;
            
            // Update case nextHearingDate
            await db.updateCase(input.caseId, ctx.firmId, ctx.user.id, {
              nextHearingDate: hearingDate,
            });
          }
        }
        
        // Handle judgment: create reminder based on appeal period
        if (input.updateType === 'judgment' && input.judgmentDate) {
          const judgmentDate = new Date(input.judgmentDate);
          const caseData = await db.getCase(input.caseId);
          
          if (caseData) {
            // Determine appeal period
            let appealPeriod = 30; // Default 30 days
            if (input.customAppealPeriod && input.customAppealPeriod.trim() !== '') {
              appealPeriod = parseInt(input.customAppealPeriod);
            } else if (input.appealPeriodDays && input.appealPeriodDays !== 'custom') {
              appealPeriod = parseInt(input.appealPeriodDays);
            }
            
            // Update case: set judgment date, move nextHearingDate to lastHearingDate, set status to decided
            await db.updateCase(input.caseId, ctx.firmId, ctx.user.id, {
              judgmentDate: judgmentDate,
              lastHearingDate: caseData.nextHearingDate || null,
              nextHearingDate: null,
              status: 'decided',
            });
            
            // Create judgment appeal reminder
            await db.createJudgmentReminder(
              input.caseId,
              ctx.firmId,
              judgmentDate,
              caseData.title,
              appealPeriod
            );
          }
        }
        
        const updateId = await db.createCaseUpdate({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
          hearingDate: input.hearingDate ? new Date(input.hearingDate) : undefined,
          judgmentDate: input.judgmentDate ? new Date(input.judgmentDate) : undefined,
          appealPeriodDays: input.customAppealPeriod && input.customAppealPeriod.trim() !== '' 
            ? parseInt(input.customAppealPeriod)
            : (input.appealPeriodDays && input.appealPeriodDays !== 'custom' ? parseInt(input.appealPeriodDays) : undefined),
          relatedEventId,
        });
        
        return { id: updateId };
      }),

    // Update case update
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          title: z.string().optional(),
          description: z.string().optional(),
          outcome: z.string().optional(),
          nextSteps: z.string().optional(),
          isImportant: z.boolean().optional(),
          hearingDate: z.string().optional(),
          judgmentDate: z.string().optional(),
          appealPeriodDays: z.string().optional(),
          customAppealPeriod: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, hearingDate, judgmentDate, appealPeriodDays, customAppealPeriod, ...updates } = input;
        
        // Prepare date updates
        const dateUpdates: any = {};
        if (hearingDate) {
          dateUpdates.hearingDate = new Date(hearingDate);
        }
        if (judgmentDate) {
          dateUpdates.judgmentDate = new Date(judgmentDate);
        }
        if (appealPeriodDays || customAppealPeriod) {
          dateUpdates.appealPeriodDays = customAppealPeriod && customAppealPeriod.trim() !== '' 
            ? parseInt(customAppealPeriod)
            : (appealPeriodDays && appealPeriodDays !== 'custom' ? parseInt(appealPeriodDays) : undefined);
        }
        
        await db.updateCaseUpdate(id, ctx.firmId, { ...updates, ...dateUpdates });
        return { success: true };
      }),

    // Delete case update
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteCaseUpdate(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  clients: router({
    // Get client statistics
    statistics: firmProcedure
      .query(async ({ ctx }) => {
        return await db.getClientStatistics(ctx.firmId);
      }),

    // List all clients
    list: firmProcedure
      .input(
        z.object({
          status: z.enum(["active", "inactive", "blocked"]).optional(),
          clientType: z.enum(["individual", "company", "government", "organization"]).optional(),
          search: z.string().optional(),
          limit: z.number().min(1).max(1000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getClients(ctx.firmId, input);
      }),

    // Get single client
    get: firmProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ ctx, input }) => {
        const client = await db.getClient(input.id);
        if (!client || client.firmId !== ctx.firmId) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Client not found" });
        }
        return client;
      }),

    // Create new client
    create: firmProcedure
      .input(
        z.object({
          name: z.string(),
          clientType: z.enum(["individual", "company", "government", "organization"]).default("individual"),
          phone: z.string().optional(),
          email: z.string().email().optional().or(z.literal('')).transform(val => val === '' ? undefined : val),
          address: z.string().optional(),
          city: z.string().optional(),
          country: z.string().optional(),
          nationalId: z.string().optional(),
          passportNumber: z.string().optional(),
          tradeLicenseNumber: z.string().optional(),
          taxNumber: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const clientId = await db.createClient({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { id: clientId };
      }),

    // Update client
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          name: z.string().optional(),
          clientType: z.enum(["individual", "company", "government", "organization"]).optional(),
          phone: z.string().optional(),
          email: z.string().email().optional(),
          address: z.string().optional(),
          city: z.string().optional(),
          country: z.string().optional(),
          nationalId: z.string().optional(),
          passportNumber: z.string().optional(),
          tradeLicenseNumber: z.string().optional(),
          taxNumber: z.string().optional(),
          notes: z.string().optional(),
          status: z.enum(["active", "inactive", "blocked"]).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...updates } = input;
        await db.updateClient(id, ctx.firmId, updates);
        return { success: true };
      }),

    // Delete client
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteClient(input.id, ctx.firmId);
        return { success: true };
      }),

    // Get client's cases
    cases: firmProcedure
      .input(z.object({ clientId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getClientCases(input.clientId, ctx.firmId);
      }),

    // Get client's general work
    work: firmProcedure
      .input(z.object({ clientId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getClientWork(input.clientId, ctx.firmId);
      }),

    // Get client documents
    documents: firmProcedure
      .input(z.object({ clientId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getClientDocuments(input.clientId);
      }),

    // Upload client document
    uploadDocument: firmProcedure
      .input(
        z.object({
          clientId: z.string(),
          title: z.string(),
          description: z.string().optional(),
          documentType: z.enum([
            "national_id",
            "passport",
            "trade_license",
            "tax_certificate",
            "poa",
            "contract",
            "other"
          ]),
          fileUrl: z.string(),
          fileSize: z.number().optional(),
          mimeType: z.string().optional(),
          expiryDate: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const docId = await db.createClientDocument({
          ...input,
          firmId: ctx.firmId,
          uploadedBy: ctx.user.id,
        });
        return { id: docId };
      }),

    // Delete client document
    deleteDocument: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteClientDocument(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  generalWork: router({
    // List all general work
    list: firmProcedure
      .input(
        z.object({
          status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
          workType: z.enum([
            "consultation",
            "legal_notice",
            "contract_drafting",
            "contract_review",
            "legal_opinion",
            "document_translation",
            "notarization",
            "registration",
            "other"
          ]).optional(),
          clientId: z.string().optional(),
          assignedTo: z.string().optional(),
          search: z.string().optional(),
          limit: z.number().min(1).max(1000).default(50),
          offset: z.number().min(0).default(0),
        })
      )
      .query(async ({ ctx, input }) => {
        return await db.getGeneralWork(ctx.firmId, input);
      }),

    // Get single work item
    get: firmProcedure
      .input(z.object({ id: z.string() }))
      .query(async ({ ctx, input }) => {
        const work = await db.getGeneralWorkItem(input.id);
        if (!work || work.firmId !== ctx.firmId) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Work item not found" });
        }
        return work;
      }),

    // Create new general work
    create: firmProcedure
      .input(
        z.object({
          clientId: z.string(),
          title: z.string(),
          description: z.string().optional(),
          workType: z.enum([
            "consultation",
            "legal_notice",
            "contract_drafting",
            "contract_review",
            "legal_opinion",
            "document_translation",
            "notarization",
            "registration",
            "other"
          ]),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          fee: z.number().optional(),
          startDate: z.date().optional(),
          dueDate: z.date().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const workId = await db.createGeneralWork({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { id: workId };
      }),

    // Update general work
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          title: z.string().optional(),
          description: z.string().optional(),
          status: z.enum(["pending", "in_progress", "completed", "cancelled"]).optional(),
          priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
          fee: z.number().optional(),
          paid: z.number().optional(),
          paymentStatus: z.enum(["unpaid", "partial", "paid"]).optional(),
          startDate: z.date().optional(),
          completionDate: z.date().optional(),
          dueDate: z.date().optional(),
          assignedTo: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...updates } = input;
        await db.updateGeneralWork(id, ctx.firmId, updates);
        return { success: true };
      }),

    // Delete general work
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteGeneralWork(input.id, ctx.firmId);
        return { success: true };
      }),

    // Get work documents
    documents: firmProcedure
      .input(z.object({ workId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getGeneralWorkDocuments(input.workId);
      }),

    // Upload general work document
    uploadDocument: firmProcedure
      .input(
        z.object({
          workId: z.string(),
          title: z.string(),
          description: z.string().optional(),
          documentType: z.enum([
            "contract",
            "invoice",
            "receipt",
            "correspondence",
            "agreement",
            "report",
            "other"
          ]).default("other"),
          fileUrl: z.string(),
          fileSize: z.number().optional(),
          mimeType: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const docId = await db.createGeneralWorkDocument({
          ...input,
          firmId: ctx.firmId,
          uploadedBy: ctx.user.id,
        });
        return { id: docId };
      }),

    // Delete general work document
    deleteDocument: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteGeneralWorkDocument(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  reminders: router({
    // List active reminders for the firm
    list: firmProcedure.query(async ({ ctx }) => {
      return await db.getReminders(ctx.firmId);
    }),

    // Get active reminders count
    count: firmProcedure.query(async ({ ctx }) => {
      const reminders = await db.getReminders(ctx.firmId);
      return reminders.filter(r => r.status === 'active').length;
    }),

    // Create a reminder
    create: firmProcedure
      .input(
        z.object({
          reminderType: z.enum(["judgment_appeal", "document_expiry", "hearing", "deadline", "custom"]),
          relatedEntityType: z.enum(["case", "client", "event", "document"]).optional(),
          relatedEntityId: z.string().optional(),
          title: z.string(),
          message: z.string(),
          dueDate: z.date(),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
          expiresAt: z.date().optional(),
          metadata: z.any().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const reminderId = await db.createReminder({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
          isAutoGenerated: false,
        });
        return { id: reminderId };
      }),

    // Update reminder status (snooze, complete, dismiss)
    updateStatus: firmProcedure
      .input(
        z.object({
          id: z.string(),
          status: z.enum(["active", "snoozed", "completed", "dismissed"]),
          snoozedUntil: z.date().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await db.updateReminderStatus(input.id, ctx.firmId, input.status, input.snoozedUntil);
        return { success: true };
      }),

    // Extend reminder expiry date
    extend: firmProcedure
      .input(
        z.object({
          id: z.string(),
          newExpiryDate: z.date(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        await db.extendReminder(input.id, ctx.firmId, input.newExpiryDate);
        return { success: true };
      }),

    // Delete reminder
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteReminder(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  draftDocuments: router({
    // Upload document (handled via separate upload endpoint)
    // This creates the database record after S3 upload
    create: firmProcedure
      .input(
        z.object({
          id: z.string(),
          filename: z.string(),
          originalFilename: z.string(),
          fileType: z.string(),
          fileSize: z.number(),
          s3Key: z.string(),
          s3Url: z.string(),
          description: z.string().optional(),
          tags: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const docData: any = {
          id: input.id,
          filename: input.filename,
          originalFilename: input.originalFilename,
          fileType: input.fileType,
          fileSize: input.fileSize,
          s3Key: input.s3Key,
          s3Url: input.s3Url,
          firmId: ctx.firmId,
          uploadedBy: ctx.user.id,
        };
        
        if (input.description) {
          docData.description = input.description;
        }
        
        if (input.tags && input.tags.length > 0) {
          docData.tags = input.tags;
        }
        
        await db.createDraftDocument(docData);
        return { success: true };
      }),

    // List all draft documents for the firm
    list: firmProcedure.query(async ({ ctx }) => {
      return await db.getDraftDocuments(ctx.firmId);
    }),

    // List user's own draft documents
    listMine: firmProcedure.query(async ({ ctx }) => {
      return await db.getDraftDocuments(ctx.firmId, ctx.user.id);
    }),

    // Delete a draft document
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        const doc = await db.deleteDraftDocument(input.id, ctx.firmId);
        return { success: true, s3Key: doc.s3Key };
      }),
  }),

  expenses: router({
    // Get all expenses for a case
    list: firmProcedure
      .input(z.object({ caseId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getCaseExpenses(input.caseId);
      }),

    // Get total expenses for a case
    getTotal: firmProcedure
      .input(z.object({ caseId: z.string() }))
      .query(async ({ ctx, input }) => {
        return await db.getCaseTotalExpenses(input.caseId);
      }),

    // Get total expenses for related cases
    getRelatedTotal: firmProcedure
      .input(z.object({ caseIds: z.array(z.string()) }))
      .query(async ({ ctx, input }) => {
        return await db.getRelatedCasesTotalExpenses(input.caseIds);
      }),

    // Create new expense
    create: firmProcedure
      .input(
        z.object({
          caseId: z.string(),
          expenseType: z.enum([
            "filing_registration_fees",
            "expert_expenses",
            "notification_expenses",
            "petition_expenses",
            "legal_notice_expenses",
            "translation_fees",
            "travel_expenses",
            "witness_fees",
            "bailiff_enforcement_fees",
            "appeal_fees",
            "consultation_fees",
            "court_transcript_fees",
            "document_preparation_fees",
            "other"
          ]),
          customExpenseType: z.string().optional().nullable(),
          amount: z.number().positive(),
          currency: z.string().default("AED"),
          description: z.string().optional(),
          expenseDate: z.date(),
          attachmentUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const expenseId = await db.createCaseExpense({
          ...input,
          firmId: ctx.firmId,
          createdBy: ctx.user.id,
        });
        return { success: true, id: expenseId };
      }),

    // Update expense
    update: firmProcedure
      .input(
        z.object({
          id: z.string(),
          expenseType: z.enum([
            "filing_registration_fees",
            "expert_expenses",
            "notification_expenses",
            "petition_expenses",
            "legal_notice_expenses",
            "translation_fees",
            "travel_expenses",
            "witness_fees",
            "bailiff_enforcement_fees",
            "appeal_fees",
            "consultation_fees",
            "court_transcript_fees",
            "document_preparation_fees",
            "other"
          ]).optional(),
          customExpenseType: z.string().optional().nullable(),
          amount: z.number().positive().optional(),
          currency: z.string().optional(),
          description: z.string().optional(),
          expenseDate: z.date().optional(),
          attachmentUrl: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const { id, ...updates } = input;
        await db.updateCaseExpense(id, ctx.firmId, updates);
        return { success: true };
      }),

    // Delete expense
    delete: firmProcedure
      .input(z.object({ id: z.string() }))
      .mutation(async ({ ctx, input }) => {
        await db.deleteCaseExpense(input.id, ctx.firmId);
        return { success: true };
      }),
  }),

  users: router({
    // List users in the firm
    list: firmProcedure.query(async ({ ctx }) => {
      return await db.getFirmUsers(ctx.firmId);
    }),
  }),

  ai: aiRouter,
  stripe: stripeRouter,
  subscriptionStatus: subscriptionStatusRouter,
});

export type AppRouter = typeof appRouter;

