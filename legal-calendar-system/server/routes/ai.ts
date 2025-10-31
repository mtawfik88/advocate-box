import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import * as db from "../db";
import { TRPCError } from "@trpc/server";

const chatMessageSchema = z.object({
  message: z.string(),
  conversationHistory: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
});

const executeActionSchema = z.object({
  action: z.enum(['update_event', 'create_event', 'delete_event', 'update_case', 'create_reminder']),
  params: z.record(z.any()),
});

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

// Helper function to parse dates from natural language
function parseDateFromMessage(message: string): Date | null {
  const lowerMessage = message.toLowerCase();
  
  // Check for specific date patterns
  const datePatterns = [
    /(\d{1,2})\/(\d{1,2})\/(\d{4})/,  // MM/DD/YYYY or DD/MM/YYYY
    /(\d{4})-(\d{1,2})-(\d{1,2})/,    // YYYY-MM-DD
    /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* (\d{1,2})/i,  // Month Day
  ];
  
  for (const pattern of datePatterns) {
    const match = message.match(pattern);
    if (match) {
      try {
        return new Date(match[0]);
      } catch (e) {
        continue;
      }
    }
  }
  
  // Check for relative dates
  if (lowerMessage.includes('tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }
  
  if (lowerMessage.includes('next week')) {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    return nextWeek;
  }
  
  return null;
}

// Helper function to detect action intent
function detectActionIntent(message: string): { action: string; confidence: number } | null {
  const lowerMessage = message.toLowerCase();
  
  // Update event patterns
  if (lowerMessage.match(/(change|modify|update|reschedule|move).*(meeting|event|hearing)/)) {
    return { action: 'update_event', confidence: 0.9 };
  }
  
  // Create event patterns
  if (lowerMessage.match(/(create|add|schedule|set up).*(meeting|event|hearing)/)) {
    return { action: 'create_event', confidence: 0.9 };
  }
  
  // Delete event patterns
  if (lowerMessage.match(/(delete|remove|cancel).*(meeting|event|hearing)/)) {
    return { action: 'delete_event', confidence: 0.9 };
  }
  
  // Create reminder patterns
  if (lowerMessage.match(/(create|add|set).*(reminder|alert)/)) {
    return { action: 'create_reminder', confidence: 0.9 };
  }
  
  return null;
}

export const aiRouter = router({
  chat: firmProcedure
    .input(chatMessageSchema)
    .mutation(async ({ input, ctx }) => {
      const firmId = ctx.firmId;
      const message = input.message.toLowerCase();
      
      // Detect if this is an action request
      const actionIntent = detectActionIntent(message);
      
      if (actionIntent && actionIntent.confidence > 0.7) {
        // This is an action request - provide guidance
        const newDate = parseDateFromMessage(input.message);
        
        if (actionIntent.action === 'update_event') {
          if (newDate) {
            return {
              message: `I understand you want to reschedule a meeting to ${newDate.toLocaleDateString()}. To help you with this, I need:\n\n1. Which meeting/event would you like to reschedule?\n2. What should be the new time?\n\nPlease provide the event title or case number, and I'll help you update it.\n\n💡 **Tip:** You can also update events directly from the Calendar page by clicking on the event and selecting "Edit".`,
              suggestedAction: {
                type: 'update_event',
                newDate: newDate.toISOString(),
              },
            };
          } else {
            return {
              message: `I can help you reschedule a meeting! Please provide:\n\n1. Which meeting/event (title or case number)\n2. New date and time\n\nExample: "Change the hearing for Case #1001 to November 5 at 10:00 AM"\n\n💡 **Tip:** You can also update events directly from the Calendar page.`,
            };
          }
        }
        
        if (actionIntent.action === 'create_event') {
          return {
            message: `I can guide you to create a new event! Please provide:\n\n1. Event title\n2. Date and time\n3. Event type (hearing, meeting, deadline)\n4. Related case (optional)\n\n💡 **Quick Action:** Click the "Schedule Event" button in the top navigation to create an event with a user-friendly form.`,
          };
        }
        
        if (actionIntent.action === 'create_reminder') {
          return {
            message: `I can help you create a reminder! Please provide:\n\n1. Reminder title\n2. Due date and time\n3. Priority (low, medium, high, urgent)\n4. Related case (optional)\n\n💡 **Quick Action:** Click the "Create Reminder" button to use the reminder form.`,
          };
        }
      }
      
      // Query all relevant data for information requests
      const [allCases, allEvents, allReminders] = await Promise.all([
        db.getCases(firmId, { limit: 1000, offset: 0 }),
        db.getEvents(firmId, { limit: 1000, offset: 0 }),
        db.getReminders(firmId),
      ]);

      let response = '';
      const now = new Date();
      const nextWeekStart = new Date(now);
      nextWeekStart.setDate(now.getDate() + 1);
      const nextWeekEnd = new Date(now);
      nextWeekEnd.setDate(now.getDate() + 7);

      if (message.includes('next week') || message.includes('الأسبوع القادم')) {
        const upcomingEvents = allEvents.filter(e => {
          const eventDate = new Date(e.startTime);
          return eventDate >= nextWeekStart && eventDate <= nextWeekEnd;
        });

        const upcomingReminders = allReminders.filter(r => {
          const reminderDate = new Date(r.dueTime);
          return reminderDate >= nextWeekStart && reminderDate <= nextWeekEnd && r.status === 'pending';
        });

        response = `📅 **Next Week Schedule:**\n\n`;
        
        if (upcomingEvents.length > 0) {
          response += `**Events (${upcomingEvents.length}):**\n`;
          upcomingEvents.forEach(e => {
            const date = new Date(e.startTime).toLocaleDateString();
            const time = new Date(e.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            response += `• ${e.title} - ${date} at ${time} (${e.eventType})\n`;
          });
          response += '\n';
        }

        if (upcomingReminders.length > 0) {
          response += `**Reminders (${upcomingReminders.length}):**\n`;
          upcomingReminders.forEach(r => {
            const date = new Date(r.dueTime).toLocaleDateString();
            response += `• ${r.title} - ${date} (${r.priority})\n`;
          });
        }

        if (upcomingEvents.length === 0 && upcomingReminders.length === 0) {
          response = 'You have no events or reminders scheduled for next week. 📭';
        }
      }
      else if (message.includes('reminder') || message.includes('تذكير')) {
        const pendingReminders = allReminders.filter(r => r.status === 'pending');
        const overdueReminders = allReminders.filter(r => {
          return r.status === 'pending' && new Date(r.dueTime) < now;
        });

        response = `🔔 **Reminders Summary:**\n\n`;
        response += `Total Reminders: ${allReminders.length}\n`;
        response += `Pending: ${pendingReminders.length}\n`;
        response += `Overdue: ${overdueReminders.length}\n\n`;

        if (overdueReminders.length > 0) {
          response += `**Overdue Reminders:**\n`;
          overdueReminders.slice(0, 5).forEach(r => {
            response += `• ${r.title} - ${r.priority} priority\n`;
          });
        }
      }
      else if (message.includes('case') || message.includes('قضية')) {
        const activeCases = allCases.filter(c => c.status === 'active');
        const closedCases = allCases.filter(c => c.status === 'closed');

        response = `⚖️ **Cases Summary:**\n\n`;
        response += `Total Cases: ${allCases.length}\n`;
        response += `Active: ${activeCases.length}\n`;
        response += `Closed: ${closedCases.length}\n\n`;

        if (message.includes('active') || message.includes('نشط')) {
          response += `**Active Cases:**\n`;
          activeCases.slice(0, 5).forEach(c => {
            response += `• ${c.title} - ${c.caseType} (${c.caseKind || 'N/A'})\n`;
          });
        }
      }
      else if (message.includes('deadline') || message.includes('موعد نهائي')) {
        const deadlineEvents = allEvents.filter(e => e.eventType === 'deadline');
        const upcomingDeadlines = deadlineEvents.filter(e => new Date(e.startTime) >= now);

        response = `⏰ **Deadlines:**\n\n`;
        response += `Total Deadlines: ${deadlineEvents.length}\n`;
        response += `Upcoming: ${upcomingDeadlines.length}\n\n`;

        if (upcomingDeadlines.length > 0) {
          response += `**Upcoming Deadlines:**\n`;
          upcomingDeadlines.slice(0, 5).forEach(e => {
            const date = new Date(e.startTime).toLocaleDateString();
            response += `• ${e.title} - ${date}\n`;
          });
        }
      }
      else if (message.includes('hearing') || message.includes('جلسة')) {
        const hearingEvents = allEvents.filter(e => e.eventType === 'hearing');
        const upcomingHearings = hearingEvents.filter(e => new Date(e.startTime) >= now);

        response = `🏛️ **Hearings:**\n\n`;
        response += `Total Hearings: ${hearingEvents.length}\n`;
        response += `Upcoming: ${upcomingHearings.length}\n\n`;

        if (upcomingHearings.length > 0) {
          response += `**Upcoming Hearings:**\n`;
          upcomingHearings.slice(0, 5).forEach(e => {
            const date = new Date(e.startTime).toLocaleDateString();
            const time = new Date(e.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            response += `• ${e.title} - ${date} at ${time}\n`;
          });
        }
      }
      else {
        response = `I can help you with:\n\n`;
        response += `📊 **Information Queries:**\n`;
        response += `• "What do I have next week?" - View upcoming events\n`;
        response += `• "Show my reminders" - View all reminders\n`;
        response += `• "List my cases" - View case summary\n`;
        response += `• "Show deadlines" - View upcoming deadlines\n`;
        response += `• "Show hearings" - View upcoming hearings\n\n`;
        response += `⚡ **Actions:**\n`;
        response += `• "Reschedule the meeting on [date]" - Update event dates\n`;
        response += `• "Create a reminder for [task]" - Add new reminders\n`;
        response += `• "Schedule a hearing for [case]" - Create new events\n\n`;
        response += `Try asking me a question or requesting an action!`;
      }

      return {
        message: response,
      };
    }),
});

