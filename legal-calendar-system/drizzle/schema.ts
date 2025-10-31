import { boolean, date, decimal, index, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extended with firm association for multi-tenancy.
 */
export const users = mysqlTable("users", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow(),
}, (table) => ({
  firmIdx: index("firm_idx").on(table.firmId),
}));

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Law firms table - multi-tenant isolation
 * Each firm has its own isolated data and customization
 */
export const firms = mysqlTable("firms", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  logo: text("logo"), // URL to firm logo
  primaryColor: varchar("primaryColor", { length: 7 }).default("#1e40af"), // Hex color for theming
  secondaryColor: varchar("secondaryColor", { length: 7 }).default("#3b82f6"),
  timezone: varchar("timezone", { length: 64 }).default("Asia/Dubai").notNull(),
  reminderAdvanceNoticeDays: int("reminderAdvanceNoticeDays").default(7).notNull(), // Days before deadline to show reminder
  address: text("address"),
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 320 }),
  licenseNumber: varchar("licenseNumber", { length: 100 }),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export type Firm = typeof firms.$inferSelect;
export type InsertFirm = typeof firms.$inferInsert;

/**
 * Clients table - centralized client information
 * Stores all client details, contact info, and KYC documents
 */
export const clients = mysqlTable("clients", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  clientNumber: varchar("clientNumber", { length: 100 }).notNull(), // Unique client identifier
  name: varchar("name", { length: 255 }).notNull(),
  clientType: mysqlEnum("clientType", ["individual", "company", "government", "organization"]).default("individual").notNull(),
  // Contact Information
  phone: varchar("phone", { length: 50 }),
  email: varchar("email", { length: 320 }),
  address: text("address"),
  city: varchar("city", { length: 100 }),
  country: varchar("country", { length: 100 }),
  // KYC Documents
  nationalId: varchar("nationalId", { length: 100 }),
  passportNumber: varchar("passportNumber", { length: 100 }),
  tradeLicenseNumber: varchar("tradeLicenseNumber", { length: 100 }), // For companies
  taxNumber: varchar("taxNumber", { length: 100 }),
  // Additional Details
  notes: text("notes"),
  status: mysqlEnum("status", ["active", "inactive", "blocked"]).default("active").notNull(),
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("client_firm_idx").on(table.firmId),
  clientNumberIdx: index("client_number_idx").on(table.clientNumber),
  statusIdx: index("client_status_idx").on(table.status),
}));

export type Client = typeof clients.$inferSelect;
export type InsertClient = typeof clients.$inferInsert;

/**
 * Client Documents table - store KYC and other client-related documents
 */
export const clientDocuments = mysqlTable("clientDocuments", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  clientId: varchar("clientId", { length: 64 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  documentType: mysqlEnum("documentType", [
    "national_id",
    "passport",
    "trade_license",
    "tax_certificate",
    "poa",
    "contract",
    "other"
  ]).notNull(),
  fileUrl: text("fileUrl").notNull(), // S3 URL
  fileSize: int("fileSize"), // Size in bytes
  mimeType: varchar("mimeType", { length: 100 }),
  expiryDate: timestamp("expiryDate"), // For documents that expire
  uploadedBy: varchar("uploadedBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("client_doc_firm_idx").on(table.firmId),
  clientIdx: index("client_doc_client_idx").on(table.clientId),
  typeIdx: index("client_doc_type_idx").on(table.documentType),
}));

export type ClientDocument = typeof clientDocuments.$inferSelect;
export type InsertClientDocument = typeof clientDocuments.$inferInsert;

/**
 * General Work table - for non-case legal services
 * Consultations, legal notices, contracts, etc.
 */
export const generalWork = mysqlTable("generalWork", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  clientId: varchar("clientId", { length: 64 }).notNull(), // Link to clients table
  workNumber: varchar("workNumber", { length: 100 }).notNull(), // Unique work identifier
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  workType: mysqlEnum("workType", [
    "consultation",
    "legal_notice",
    "contract_drafting",
    "contract_review",
    "legal_opinion",
    "document_translation",
    "notarization",
    "registration",
    "other"
  ]).notNull(),
  status: mysqlEnum("status", [
    "pending",
    "in_progress",
    "completed",
    "cancelled"
  ]).default("pending").notNull(),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  // Financial Information
  fee: int("fee"), // Fee in smallest currency unit (fils)
  paid: int("paid").default(0), // Amount paid
  paymentStatus: mysqlEnum("paymentStatus", ["unpaid", "partial", "paid"]).default("unpaid").notNull(),
  // Dates
  startDate: timestamp("startDate"),
  completionDate: timestamp("completionDate"),
  dueDate: timestamp("dueDate"),
  // Assignment
  assignedTo: varchar("assignedTo", { length: 64 }), // User ID
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("work_firm_idx").on(table.firmId),
  clientIdx: index("work_client_idx").on(table.clientId),
  statusIdx: index("work_status_idx").on(table.status),
  assignedIdx: index("work_assigned_idx").on(table.assignedTo),
  workNumberIdx: index("work_number_idx").on(table.workNumber),
}));

export type GeneralWork = typeof generalWork.$inferSelect;
export type InsertGeneralWork = typeof generalWork.$inferInsert;

/**
 * General Work Documents table - documents related to general work
 */
export const generalWorkDocuments = mysqlTable("generalWorkDocuments", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  workId: varchar("workId", { length: 64 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  documentType: mysqlEnum("documentType", [
    "contract",
    "notice",
    "opinion",
    "translation",
    "correspondence",
    "other"
  ]).notNull(),
  fileUrl: text("fileUrl").notNull(), // S3 URL
  fileSize: int("fileSize"), // Size in bytes
  mimeType: varchar("mimeType", { length: 100 }),
  uploadedBy: varchar("uploadedBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("work_doc_firm_idx").on(table.firmId),
  workIdx: index("work_doc_work_idx").on(table.workId),
}));

export type GeneralWorkDocument = typeof generalWorkDocuments.$inferSelect;
export type InsertGeneralWorkDocument = typeof generalWorkDocuments.$inferInsert;

/**
 * Cases table - core entity for legal case management
 * Now linked to clients table
 */
export const cases = mysqlTable("cases", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  clientId: varchar("clientId", { length: 64 }).notNull(), // Link to clients table
  caseNumber: varchar("caseNumber", { length: 100 }), // Unique case identifier (optional)
  caseYear: int("caseYear").notNull(), // Year of the case
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  caseType: mysqlEnum("caseType", [
    "civil",
    "criminal",
    "commercial",
    "family",
    "labor",
    "administrative",
    "appeal",
    "civil_appeal",
    "commercial_appeal",
    "criminal_appeal",
    "personal_status_appeal",
    "labor_appeal",
    "administrative_appeal",
    "execution_appeal",
    "cassation_appeal",
    "discrimination_appeal",
    "civil_cassation",
    "commercial_cassation",
    "criminal_cassation",
    "commercial_arbitration",
    "arbitration_execution",
    "arbitration_annulment",
    "payment_order",
    "travel_ban",
    "other"
  ]).notNull(),
  customCaseType: varchar("customCaseType", { length: 255 }), // Custom case type when "other" is selected
  claimAmount: decimal("claimAmount", { precision: 15, scale: 2 }), // Claim amount for the case
  currency: varchar("currency", { length: 10 }), // Currency code (e.g., USD, EUR, SAR)
  collectedAmount: decimal("collectedAmount", { precision: 15, scale: 2 }).default("0"), // Amount collected so far
  status: mysqlEnum("status", [
    "active",
    "pending",
    "closed",
    "archived",
    "appeal",
    "decided",
    "suspended",
    "cassation",
    "canceled"
  ]).default("active").notNull(),
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  caseStage: mysqlEnum("caseStage", [
    "under_preparation",
    "first_instance",
    "appeal",
    "execution",
    "cassation",
    "other"
  ]).default("under_preparation").notNull(),
  customCaseStage: varchar("customCaseStage", { length: 255 }), // Custom stage when "other" is selected
  relatedCaseGroupId: varchar("relatedCaseGroupId", { length: 64 }), // ID to group related cases together for synchronization
  // Legacy client fields (kept for backward compatibility, but clientId should be used)
  clientName: varchar("clientName", { length: 255 }).notNull(),
  clientType: mysqlEnum("clientType", ["individual", "company", "government", "organization"]).default("individual"),
  clientPhone: varchar("clientPhone", { length: 50 }),
  clientEmail: varchar("clientEmail", { length: 320 }),
  clientAddress: text("clientAddress"),
  clientCapacity: varchar("clientCapacity", { length: 100 }), // Client's capacity in the case (plaintiff, defendant, etc.)
  additionalClients: json("additionalClients").$type<Array<{
    name: string;
    capacity?: string;
    phone?: string;
    email?: string;
    address?: string;
  }>>(), // Additional clients beyond the primary one
  opposingParty: varchar("opposingParty", { length: 255 }),
  opposingPartyCapacity: varchar("opposingPartyCapacity", { length: 100 }), // Opposing party's capacity
  opposingPartyPhone: varchar("opposingPartyPhone", { length: 50 }),
  opposingPartyEmail: varchar("opposingPartyEmail", { length: 320 }),
  opposingPartyAddress: text("opposingPartyAddress"),
  additionalParties: json("additionalParties").$type<Array<{
    name: string;
    capacity?: string;
    phone?: string;
    email?: string;
    address?: string;
  }>>(), // Additional opposing parties beyond the primary one
  // Case relationship fields
  parentCaseId: varchar("parentCaseId", { length: 64 }), // Reference to parent case if this is a related case
  relationshipType: mysqlEnum("relationshipType", ["appeal", "execution", "related", "counterclaim"]),
  poaDocumentId: varchar("poaDocumentId", { length: 64 }), // Reference to documents table
  poaExpiryDate: timestamp("poaExpiryDate"),
  poaReminderSent: boolean("poaReminderSent").default(false).notNull(),
  court: varchar("court", { length: 255 }),
  judge: varchar("judge", { length: 255 }),
  filingDate: timestamp("filingDate"),
  nextHearingDate: timestamp("nextHearingDate"), // Next scheduled hearing date
  lastHearingDate: timestamp("lastHearingDate"), // Last hearing date (past hearing)
  judgmentDate: timestamp("judgmentDate"), // Date of judgment if issued
  closedDate: timestamp("closedDate"),
  assignedTo: varchar("assignedTo", { length: 64 }), // User ID
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("case_firm_idx").on(table.firmId),
  clientIdx: index("case_client_idx").on(table.clientId),
  statusIdx: index("case_status_idx").on(table.status),
  assignedIdx: index("case_assigned_idx").on(table.assignedTo),
  caseNumberIdx: index("case_number_idx").on(table.caseNumber),
  parentCaseIdx: index("case_parent_idx").on(table.parentCaseId),
}));

export type Case = typeof cases.$inferSelect;
export type InsertCase = typeof cases.$inferInsert;

/**
 * Case History table - audit trail for all case changes
 */
export const caseHistory = mysqlTable("caseHistory", {
  id: varchar("id", { length: 64 }).primaryKey(),
  caseId: varchar("caseId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  action: mysqlEnum("action", [
    "created",
    "updated",
    "status_changed",
    "document_added",
    "note_added",
    "event_scheduled",
    "assigned",
    "closed",
    "reopened"
  ]).notNull(),
  fieldChanged: varchar("fieldChanged", { length: 100 }), // Which field was changed
  oldValue: text("oldValue"),
  newValue: text("newValue"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow(),
}, (table) => ({
  caseIdx: index("history_case_idx").on(table.caseId),
  userIdx: index("history_user_idx").on(table.userId),
  createdIdx: index("history_created_idx").on(table.createdAt),
}));

export type CaseHistory = typeof caseHistory.$inferSelect;
export type InsertCaseHistory = typeof caseHistory.$inferInsert;

/**
 * Events table - calendar events for cases (hearings, meetings, deadlines)
 */
export const events = mysqlTable("events", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  caseId: varchar("caseId", { length: 64 }), // Optional - can be general events
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  eventType: mysqlEnum("eventType", [
    "hearing",
    "meeting",
    "deadline",
    "filing",
    "consultation",
    "appeal",
    "other"
  ]).notNull(),
  location: varchar("location", { length: 500 }),
  meetingLink: text("meetingLink"), // Online meeting link (Zoom, Google Meet, Teams, etc.)
  startTime: timestamp("startTime").notNull(),
  endTime: timestamp("endTime"),
  allDay: boolean("allDay").default(false).notNull(),
  reminderMinutes: int("reminderMinutes").default(60), // Minutes before event to remind
  reminderSent: boolean("reminderSent").default(false).notNull(),
  status: mysqlEnum("status", ["scheduled", "completed", "cancelled", "rescheduled"]).default("scheduled").notNull(),
  attendees: text("attendees"), // JSON array of attendee names/emails
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  assignedTo: varchar("assignedTo", { length: 64 }), // User ID
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("event_firm_idx").on(table.firmId),
  caseIdx: index("event_case_idx").on(table.caseId),
  startTimeIdx: index("event_start_idx").on(table.startTime),
  assignedIdx: index("event_assigned_idx").on(table.assignedTo),
  reminderIdx: index("event_reminder_idx").on(table.reminderSent, table.startTime),
}));

export type Event = typeof events.$inferSelect;
export type InsertEvent = typeof events.$inferInsert;

/**
 * Documents table - store document metadata (actual files in S3)
 */
export const documents = mysqlTable("documents", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  caseId: varchar("caseId", { length: 64 }).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  documentType: mysqlEnum("documentType", [
    "memorandum",
    "document",
    "notification",
    "expert_report",
    "other"
  ]).notNull(),
  fileUrl: text("fileUrl").notNull(), // S3 URL
  fileSize: int("fileSize"), // Size in bytes
  mimeType: varchar("mimeType", { length: 100 }),
  documentDate: date("documentDate"), // Date on the document itself
  uploadedBy: varchar("uploadedBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("doc_firm_idx").on(table.firmId),
  caseIdx: index("doc_case_idx").on(table.caseId),
}));

export type Document = typeof documents.$inferSelect;
export type InsertDocument = typeof documents.$inferInsert;

/**
 * Notes table - case notes and comments
 */
export const notes = mysqlTable("notes", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  caseId: varchar("caseId", { length: 64 }).notNull(),
  title: varchar("title", { length: 255 }),
  content: text("content").notNull(),
  category: mysqlEnum("category", [
    "general",
    "strategy",
    "research",
    "client_communication",
    "court_notes",
    "evidence",
    "witness_interview",
    "legal_analysis",
    "meeting_notes",
    "todo"
  ]).default("general"),
  tags: text("tags"), // JSON array of tags
  color: varchar("color", { length: 7 }).default("#64748b"), // Hex color for visual organization
  isPinned: boolean("isPinned").default(false).notNull(),
  isPrivate: boolean("isPrivate").default(false).notNull(), // Private notes only visible to creator
  linkedEventId: varchar("linkedEventId", { length: 64 }), // Link to specific hearing/event
  attachments: text("attachments"), // JSON array of file URLs
  checklist: text("checklist"), // JSON array of checklist items
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium"),
  reminderDate: timestamp("reminderDate"), // Optional reminder date/time for the note
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("note_firm_idx").on(table.firmId),
  caseIdx: index("note_case_idx").on(table.caseId),
  createdIdx: index("note_created_idx").on(table.createdAt),
  pinnedIdx: index("note_pinned_idx").on(table.isPinned),
  categoryIdx: index("note_category_idx").on(table.category),
}));

export type Note = typeof notes.$inferSelect;
export type InsertNote = typeof notes.$inferInsert;

/**
 * Case Updates table - track significant case developments and milestones
 */
export const caseUpdates = mysqlTable("caseUpdates", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  caseId: varchar("caseId", { length: 64 }).notNull(),
  updateType: mysqlEnum("updateType", [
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
  ]).notNull(),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description").notNull(),
  outcome: text("outcome"), // For hearing results, judgments, etc.
  nextSteps: text("nextSteps"), // Recommended next actions
  hearingDate: timestamp("hearingDate"), // For hearing_scheduled updates
  judgmentDate: timestamp("judgmentDate"), // For judgment updates
  appealPeriodDays: int("appealPeriodDays"), // Appeal period in days for judgment updates
  relatedEventId: varchar("relatedEventId", { length: 64 }), // Link to calendar event if applicable
  relatedDocumentId: varchar("relatedDocumentId", { length: 64 }), // Link to document if applicable
  isImportant: boolean("isImportant").default(false).notNull(), // Flag critical updates
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("update_firm_idx").on(table.firmId),
  caseIdx: index("update_case_idx").on(table.caseId),
  typeIdx: index("update_type_idx").on(table.updateType),
  createdIdx: index("update_created_idx").on(table.createdAt),
  importantIdx: index("update_important_idx").on(table.isImportant),
}));

export type CaseUpdate = typeof caseUpdates.$inferSelect;
export type InsertCaseUpdate = typeof caseUpdates.$inferInsert;


/**
 * Reminders table - automated and manual reminders for important dates and actions
 * Tracks judgment appeals, document expiries, and custom reminders
 */
export const reminders = mysqlTable("reminders", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  reminderType: mysqlEnum("reminderType", [
    "judgment_appeal",      // Auto-created when judgment is issued
    "document_expiry",      // Client ID, license, POA expiry
    "hearing",             // Hearing reminder
    "deadline",            // General deadline
    "custom"               // User-created reminder
  ]).notNull(),
  relatedEntityType: mysqlEnum("relatedEntityType", ["case", "client", "event", "document"]),
  relatedEntityId: varchar("relatedEntityId", { length: 64 }),
  title: varchar("title", { length: 500 }).notNull(),
  message: text("message").notNull(),
  dueDate: timestamp("dueDate").notNull(),
  status: mysqlEnum("status", ["active", "snoozed", "completed", "dismissed"]).default("active").notNull(),
  snoozedUntil: timestamp("snoozedUntil"),
  expiresAt: timestamp("expiresAt"), // Auto-dismiss after this date (e.g., 30 days for judgments)
  priority: mysqlEnum("priority", ["low", "medium", "high", "urgent"]).default("medium").notNull(),
  isAutoGenerated: boolean("isAutoGenerated").default(false).notNull(),
  metadata: json("metadata"), // Store additional context (e.g., judgment date, document type)
  createdBy: varchar("createdBy", { length: 64 }),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("reminder_firm_idx").on(table.firmId),
  typeIdx: index("reminder_type_idx").on(table.reminderType),
  statusIdx: index("reminder_status_idx").on(table.status),
  dueDateIdx: index("reminder_due_date_idx").on(table.dueDate),
  expiresIdx: index("reminder_expires_idx").on(table.expiresAt),
}));

export type Reminder = typeof reminders.$inferSelect;
export type InsertReminder = typeof reminders.$inferInsert;



/**
 * Draft Assistant Documents table
 * Stores uploaded documents for AI-powered legal drafting and review
 */
export const draftDocuments = mysqlTable("draft_documents", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  uploadedBy: varchar("uploadedBy", { length: 64 }).notNull(),
  filename: varchar("filename", { length: 255 }).notNull(),
  originalFilename: varchar("originalFilename", { length: 255 }).notNull(),
  fileType: varchar("fileType", { length: 100 }).notNull(), // pdf, docx, doc, txt - increased to 100 for long MIME types
  fileSize: int("fileSize").notNull(), // in bytes
  s3Key: varchar("s3Key", { length: 512 }).notNull(), // S3 object key
  s3Url: text("s3Url").notNull(), // Public URL to access the document
  description: text("description"), // Optional user description
  tags: json("tags"), // Array of tags for categorization
  uploadedAt: timestamp("uploadedAt").defaultNow(),
}, (table) => ({
  firmIdx: index("draft_doc_firm_idx").on(table.firmId),
  uploaderIdx: index("draft_doc_uploader_idx").on(table.uploadedBy),
  uploadedAtIdx: index("draft_doc_uploaded_at_idx").on(table.uploadedAt),
}));

export type DraftDocument = typeof draftDocuments.$inferSelect;
export type InsertDraftDocument = typeof draftDocuments.$inferInsert;



/**
 * Case Expenses table - track all expenses related to cases
 * Includes court fees, lawyer fees, expert fees, travel costs, etc.
 */
export const caseExpenses = mysqlTable("caseExpenses", {
  id: varchar("id", { length: 64 }).primaryKey(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  caseId: varchar("caseId", { length: 64 }).notNull(),
  expenseType: mysqlEnum("expenseType", [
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
  ]).notNull(),
  customExpenseType: varchar("customExpenseType", { length: 255 }), // Custom type when "other" is selected
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("AED").notNull(),
  description: text("description"),
  expenseDate: timestamp("expenseDate").notNull(),
  attachmentId: varchar("attachmentId", { length: 64 }), // Reference to documents table for receipt/invoice
  attachmentUrl: text("attachmentUrl"), // Direct S3 URL for receipt/invoice
  createdBy: varchar("createdBy", { length: 64 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  firmIdx: index("expense_firm_idx").on(table.firmId),
  caseIdx: index("expense_case_idx").on(table.caseId),
  typeIdx: index("expense_type_idx").on(table.expenseType),
  dateIdx: index("expense_date_idx").on(table.expenseDate),
}));

export type CaseExpense = typeof caseExpenses.$inferSelect;
export type InsertCaseExpense = typeof caseExpenses.$inferInsert;



/**
 * Subscription Plans table - defines available subscription tiers
 * Essential ($49), Professional ($99), Enterprise ($199)
 */
export const subscriptionPlans = mysqlTable("subscriptionPlans", {
  id: varchar("id", { length: 64 }).primaryKey(),
  planType: mysqlEnum("planType", ["essential", "professional", "enterprise"]).notNull().unique(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("USD").notNull(),
  billingPeriod: mysqlEnum("billingPeriod", ["monthly", "yearly"]).default("monthly").notNull(),
  trialDays: int("trialDays").default(14).notNull(),
  // Feature limits
  maxCases: int("maxCases"), // null = unlimited
  maxStorageGB: int("maxStorageGB"), // in GB, null = unlimited
  maxUsers: int("maxUsers"), // null = unlimited
  // Feature flags
  hasAdvancedAutomation: boolean("hasAdvancedAutomation").default(false).notNull(),
  hasClientPortal: boolean("hasClientPortal").default(false).notNull(),
  hasApiAccess: boolean("hasApiAccess").default(false).notNull(),
  hasPrioritySupport: boolean("hasPrioritySupport").default(false).notNull(),
  hasDedicatedAccountManager: boolean("hasDedicatedAccountManager").default(false).notNull(),
  hasCustomIntegrations: boolean("hasCustomIntegrations").default(false).notNull(),
  hasWhiteLabel: boolean("hasWhiteLabel").default(false).notNull(),
  // Status
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
});

export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertSubscriptionPlan = typeof subscriptionPlans.$inferInsert;

/**
 * User Subscriptions table - tracks each user's active subscription
 * Handles trials, payments, and subscription lifecycle
 */
export const userSubscriptions = mysqlTable("userSubscriptions", {
  id: varchar("id", { length: 64 }).primaryKey(),
  userId: varchar("userId", { length: 64 }).notNull(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  planId: varchar("planId", { length: 64 }).notNull(),
  planType: mysqlEnum("planType", ["essential", "professional", "enterprise"]).notNull(),
  // Subscription status
  status: mysqlEnum("status", [
    "trial",           // In free trial period
    "active",          // Paid and active
    "past_due",        // Payment failed, grace period
    "canceled",        // User canceled, active until period end
    "expired"          // Subscription ended
  ]).default("trial").notNull(),
  // Dates
  startDate: timestamp("startDate").notNull(),
  currentPeriodStart: timestamp("currentPeriodStart").notNull(),
  currentPeriodEnd: timestamp("currentPeriodEnd").notNull(),
  trialEndsAt: timestamp("trialEndsAt"),
  canceledAt: timestamp("canceledAt"),
  endedAt: timestamp("endedAt"),
  // Payment info
  stripeCustomerId: varchar("stripeCustomerId", { length: 255 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 255 }),
  stripePaymentMethodId: varchar("stripePaymentMethodId", { length: 255 }),
  lastPaymentDate: timestamp("lastPaymentDate"),
  nextPaymentDate: timestamp("nextPaymentDate"),
  // Metadata
  createdAt: timestamp("createdAt").defaultNow(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow(),
}, (table) => ({
  userIdx: index("subscription_user_idx").on(table.userId),
  firmIdx: index("subscription_firm_idx").on(table.firmId),
  statusIdx: index("subscription_status_idx").on(table.status),
  stripeCustomerIdx: index("subscription_stripe_customer_idx").on(table.stripeCustomerId),
}));

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = typeof userSubscriptions.$inferInsert;

/**
 * Payment History table - tracks all payment transactions
 */
export const paymentHistory = mysqlTable("paymentHistory", {
  id: varchar("id", { length: 64 }).primaryKey(),
  subscriptionId: varchar("subscriptionId", { length: 64 }).notNull(),
  userId: varchar("userId", { length: 64 }).notNull(),
  firmId: varchar("firmId", { length: 64 }).notNull(),
  // Payment details
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency", { length: 10 }).default("USD").notNull(),
  status: mysqlEnum("status", ["pending", "succeeded", "failed", "refunded"]).notNull(),
  paymentMethod: varchar("paymentMethod", { length: 50 }), // card, bank_transfer, etc.
  // Stripe info
  stripePaymentIntentId: varchar("stripePaymentIntentId", { length: 255 }),
  stripeChargeId: varchar("stripeChargeId", { length: 255 }),
  stripeInvoiceId: varchar("stripeInvoiceId", { length: 255 }),
  // Metadata
  description: text("description"),
  failureReason: text("failureReason"),
  receiptUrl: text("receiptUrl"),
  paidAt: timestamp("paidAt"),
  createdAt: timestamp("createdAt").defaultNow(),
}, (table) => ({
  subscriptionIdx: index("payment_subscription_idx").on(table.subscriptionId),
  userIdx: index("payment_user_idx").on(table.userId),
  statusIdx: index("payment_status_idx").on(table.status),
}));

export type PaymentHistory = typeof paymentHistory.$inferSelect;
export type InsertPaymentHistory = typeof paymentHistory.$inferInsert;

