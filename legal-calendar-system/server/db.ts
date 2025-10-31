import { eq, and, lte, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, userSubscriptions, paymentHistory } from "../drizzle/schema";
import { ENV } from './_core/env';
import { nanoid } from 'nanoid';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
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
  if (!user.id) {
    throw new Error("User ID is required for upsert");
  }
  if (!user.firmId) {
    throw new Error("Firm ID is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      id: user.id,
      firmId: user.firmId,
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
    if (user.role === undefined) {
      if (user.id === ENV.ownerOpenId) {
        user.role = 'admin';
        values.role = 'admin';
        updateSet.role = 'admin';
      }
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

export async function getUser(id: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Get or create a default firm for a user
 * This ensures every user has a firm association
 */
export async function getOrCreateDefaultFirm(userId: string): Promise<string> {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }

  // Check if user already has a firm
  const existingUser = await getUser(userId);
  if (existingUser?.firmId) {
    return existingUser.firmId;
  }

  // Create a default firm for this user
  const firmId = `firm_${userId}_${Date.now()}`;
  const { firms } = await import("../drizzle/schema");
  
  await db.insert(firms).values({
    id: firmId,
    name: "My Law Firm",
    timezone: "Asia/Dubai",
    isActive: true,
  });

  return firmId;
}

// TODO: add feature queries here as your schema grows.


/**
 * Firm management
 */
export async function getFirm(firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { firms } = await import("../drizzle/schema");
  const result = await db.select().from(firms).where(eq(firms.id, firmId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateFirm(firmId: string, updates: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { firms } = await import("../drizzle/schema");
  await db.update(firms).set(updates).where(eq(firms.id, firmId));
}

export async function getFirmUsers(firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(users).where(eq(users.firmId, firmId));
  return result;
}

/**
 * Case management
 */
export async function getCases(
  firmId: string,
  filters: { status?: string; assignedTo?: string; limit: number; offset: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  const { and, sql } = await import("drizzle-orm");
  
  const conditions = [eq(cases.firmId, firmId)];
  if (filters.status) conditions.push(eq(cases.status, filters.status as any));
  if (filters.assignedTo) conditions.push(eq(cases.assignedTo, filters.assignedTo));
  
  // Create alias for parent case
  const parentCase = sql`parent_case`;
  
  const result = await db
    .select({
      id: cases.id,
      firmId: cases.firmId,
      caseNumber: cases.caseNumber,
      caseYear: cases.caseYear,
      title: cases.title,
      description: cases.description,
      caseType: cases.caseType,
      customCaseType: cases.customCaseType,
      status: cases.status,
      priority: cases.priority,
      caseStage: cases.caseStage,
      customCaseStage: cases.customCaseStage,
      relatedCaseGroupId: cases.relatedCaseGroupId,
      clientName: cases.clientName,
      clientType: cases.clientType,
      clientPhone: cases.clientPhone,
      clientEmail: cases.clientEmail,
      clientAddress: cases.clientAddress,
      opposingParty: cases.opposingParty,
      opposingPartyPhone: cases.opposingPartyPhone,
      opposingPartyEmail: cases.opposingPartyEmail,
      opposingPartyAddress: cases.opposingPartyAddress,
      parentCaseId: cases.parentCaseId,
      relationshipType: cases.relationshipType,
      poaDocumentId: cases.poaDocumentId,
      poaExpiryDate: cases.poaExpiryDate,
      poaReminderSent: cases.poaReminderSent,
      court: cases.court,
      judge: cases.judge,
      filingDate: cases.filingDate,
      closedDate: cases.closedDate,
      assignedTo: cases.assignedTo,
      createdBy: cases.createdBy,
      createdAt: cases.createdAt,
      updatedAt: cases.updatedAt,
      parentCaseNumber: sql<string | null>`(SELECT caseNumber FROM cases AS pc WHERE pc.id = ${cases.parentCaseId})`.as('parentCaseNumber'),
    })
    .from(cases)
    .where(and(...conditions))
    .limit(filters.limit)
    .offset(filters.offset);
  
  return result;
}

export async function getCase(caseId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  const { or } = await import("drizzle-orm");
  
  // Support both internal ID (case_xxx) and case number (10001)
  const result = await db.select().from(cases).where(
    or(
      eq(cases.id, caseId),
      eq(cases.caseNumber, caseId)
    )
  ).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createCase(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  const caseId = `case_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(cases).values({ id: caseId, ...data } as any);
  
  // Log history
  await createCaseHistory({
    caseId,
    userId: data.createdBy as string,
    action: "created",
    notes: "Case created",
  });
  
  return caseId;
}

export async function updateCase(
  caseId: string,
  firmId: string,
  userId: string,
  updates: Record<string, unknown>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  // Get old values for history
  const oldCase = await getCase(caseId);
  if (!oldCase || oldCase.firmId !== firmId) {
    throw new Error("Case not found");
  }
  
  await db.update(cases).set(updates).where(and(eq(cases.id, caseId), eq(cases.firmId, firmId)));
  
  // Log history for each changed field
  for (const [field, newValue] of Object.entries(updates)) {
    const oldValue = (oldCase as any)[field];
    if (oldValue !== newValue) {
      await createCaseHistory({
        caseId,
        userId,
        action: field === "status" ? "status_changed" : "updated",
        fieldChanged: field,
        oldValue: oldValue ? String(oldValue) : null,
        newValue: newValue ? String(newValue) : null,
      });
    }
  }
}

/**
 * Case history
 */
export async function getCaseHistory(caseId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseHistory } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");
  
  const result = await db
    .select()
    .from(caseHistory)
    .where(eq(caseHistory.caseId, caseId))
    .orderBy(desc(caseHistory.createdAt));
  
  return result;
}

export async function createCaseHistory(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseHistory } = await import("../drizzle/schema");
  const historyId = `history_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(caseHistory).values({ id: historyId, ...data } as any);
}

/**
 * Events management
 */
export async function getEvents(
  firmId: string,
  filters: {
    caseId?: string;
    startDate?: Date;
    endDate?: Date;
    eventType?: string;
    status?: string;
    limit: number;
    offset: number;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { events, cases } = await import("../drizzle/schema");
  const { and, gte, lte } = await import("drizzle-orm");
  
  const conditions = [eq(events.firmId, firmId)];
  if (filters.caseId) conditions.push(eq(events.caseId, filters.caseId));
  if (filters.eventType) conditions.push(eq(events.eventType, filters.eventType as any));
  if (filters.status) conditions.push(eq(events.status, filters.status as any));
  if (filters.startDate) conditions.push(gte(events.startTime, filters.startDate));
  if (filters.endDate) conditions.push(lte(events.startTime, filters.endDate));
  
  const { asc } = await import("drizzle-orm");
  
  const result = await db
    .select({
      id: events.id,
      firmId: events.firmId,
      caseId: events.caseId,
      title: events.title,
      description: events.description,
      eventType: events.eventType,
      location: events.location,
      startTime: events.startTime,
      endTime: events.endTime,
      allDay: events.allDay,
      reminderMinutes: events.reminderMinutes,
      reminderSent: events.reminderSent,
      status: events.status,
      attendees: events.attendees,
      createdBy: events.createdBy,
      assignedTo: events.assignedTo,
      createdAt: events.createdAt,
      updatedAt: events.updatedAt,
      // Include case details
      case: {
        caseNumber: cases.caseNumber,
        caseYear: cases.caseYear,
        caseType: cases.caseType,
        title: cases.title,
        clientName: cases.clientName,
        opposingParty: cases.opposingParty,
      },
    })
    .from(events)
    .leftJoin(cases, eq(events.caseId, cases.id))
    .where(and(...conditions))
    .orderBy(asc(events.startTime))
    .limit(filters.limit)
    .offset(filters.offset);
  
  return result;
}

export async function getEvent(eventId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { events } = await import("../drizzle/schema");
  const result = await db.select().from(events).where(eq(events.id, eventId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function createEvent(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { events } = await import("../drizzle/schema");
  const eventId = `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(events).values({ id: eventId, ...data } as any);
  
  // Log to case history if associated with a case
  if (data.caseId) {
    await createCaseHistory({
      caseId: data.caseId as string,
      userId: data.createdBy as string,
      action: "event_scheduled",
      notes: `Event scheduled: ${data.title}`,
    });
  }
  
  return eventId;
}

export async function updateEvent(eventId: string, firmId: string, updates: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { events } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  await db.update(events).set(updates).where(and(eq(events.id, eventId), eq(events.firmId, firmId)));
}

export async function deleteEvent(eventId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { events } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  await db.delete(events).where(and(eq(events.id, eventId), eq(events.firmId, firmId)));
}

/**
 * Notes management
 */
export async function getNotes(
  firmId: string,
  caseId: string,
  userId: string,
  filters: { 
    limit: number; 
    offset: number;
    category?: string;
    priority?: string;
    isPinned?: boolean;
    search?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { notes } = await import("../drizzle/schema");
  const { and, or, desc, like } = await import("drizzle-orm");
  
  // Build filter conditions
  const conditions = [
    eq(notes.firmId, firmId),
    eq(notes.caseId, caseId),
    or(eq(notes.isPrivate, false), eq(notes.createdBy, userId))
  ];
  
  if (filters.category) {
    conditions.push(eq(notes.category, filters.category as any));
  }
  
  if (filters.priority) {
    conditions.push(eq(notes.priority, filters.priority as any));
  }
  
  if (filters.isPinned !== undefined) {
    conditions.push(eq(notes.isPinned, filters.isPinned));
  }
  
  if (filters.search) {
    conditions.push(
      or(
        like(notes.title, `%${filters.search}%`),
        like(notes.content, `%${filters.search}%`),
        like(notes.tags, `%${filters.search}%`)
      ) as any
    );
  }
  
  // Show all non-private notes + user's own private notes, pinned first
  const result = await db
    .select()
    .from(notes)
    .where(and(...conditions))
    .orderBy(desc(notes.isPinned), desc(notes.createdAt))
    .limit(filters.limit)
    .offset(filters.offset);
  
  return result;
}

export async function createNote(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { notes } = await import("../drizzle/schema");
  const noteId = `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(notes).values({ id: noteId, ...data } as any);
  
  // Log to case history
  await createCaseHistory({
    caseId: data.caseId as string,
    userId: data.createdBy as string,
    action: "note_added",
    notes: "Note added to case",
  });
  
  return noteId;
}

export async function updateNote(
  noteId: string,
  firmId: string,
  userId: string,
  updates: Record<string, unknown>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { notes } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  // Only allow updating own notes
  await db
    .update(notes)
    .set(updates)
    .where(and(eq(notes.id, noteId), eq(notes.firmId, firmId), eq(notes.createdBy, userId)));
}

export async function toggleNotePin(noteId: string, firmId: string, userId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { notes } = await import("../drizzle/schema");
  const { and, not } = await import("drizzle-orm");
  
  // Get current pin status
  const note = await db.select().from(notes).where(
    and(eq(notes.id, noteId), eq(notes.firmId, firmId), eq(notes.createdBy, userId))
  ).limit(1);
  
  if (note.length > 0) {
    // Toggle pin status
    await db
      .update(notes)
      .set({ isPinned: !note[0].isPinned })
      .where(and(eq(notes.id, noteId), eq(notes.firmId, firmId), eq(notes.createdBy, userId)));
  }
}

export async function deleteNote(noteId: string, firmId: string, userId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { notes } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  // Only allow deleting own notes
  await db.delete(notes).where(and(eq(notes.id, noteId), eq(notes.firmId, firmId), eq(notes.createdBy, userId)));
}

/**
 * Documents management
 */
export async function getDocuments(
  firmId: string,
  caseId: string,
  filters: { documentType?: string; limit: number; offset: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { documents } = await import("../drizzle/schema");
  const { and, desc } = await import("drizzle-orm");
  
  const conditions = [eq(documents.firmId, firmId), eq(documents.caseId, caseId)];
  if (filters.documentType) conditions.push(eq(documents.documentType, filters.documentType as any));
  
  const result = await db
    .select()
    .from(documents)
    .where(and(...conditions))
    .orderBy(desc(documents.createdAt))
    .limit(filters.limit)
    .offset(filters.offset);
  
  return result;
}

export async function createDocument(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { documents } = await import("../drizzle/schema");
  const docId = `doc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(documents).values({ id: docId, ...data } as any);
  
  // Log to case history
  await createCaseHistory({
    caseId: data.caseId as string,
    userId: data.uploadedBy as string,
    action: "document_added",
    notes: `Document uploaded: ${data.fileName}`,
  });
  
  return docId;
}

export async function updateDocument(
  docId: string,
  firmId: string,
  data: { 
    title?: string; 
    description?: string;
    documentDate?: string;
    fileUrl?: string;
    fileSize?: number;
    mimeType?: string;
  }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { documents } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  const updateData: any = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.documentDate !== undefined) updateData.documentDate = data.documentDate;
  if (data.fileUrl !== undefined) updateData.fileUrl = data.fileUrl;
  if (data.fileSize !== undefined) updateData.fileSize = data.fileSize;
  if (data.mimeType !== undefined) updateData.mimeType = data.mimeType;
  
  await db
    .update(documents)
    .set(updateData)
    .where(and(eq(documents.id, docId), eq(documents.firmId, firmId)));
}

export async function deleteDocument(docId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { documents } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  await db.delete(documents).where(and(eq(documents.id, docId), eq(documents.firmId, firmId)));
}



/**
 * Case Updates management
 */
export async function getCaseUpdates(
  firmId: string,
  caseId: string,
  filters: { limit: number; offset: number }
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseUpdates } = await import("../drizzle/schema");
  const { and, desc } = await import("drizzle-orm");
  
  const result = await db
    .select()
    .from(caseUpdates)
    .where(
      and(
        eq(caseUpdates.firmId, firmId),
        eq(caseUpdates.caseId, caseId)
      )
    )
    .orderBy(desc(caseUpdates.createdAt))
    .limit(filters.limit)
    .offset(filters.offset);
  
  return result;
}

export async function createCaseUpdate(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseUpdates } = await import("../drizzle/schema");
  const updateId = `update_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await db.insert(caseUpdates).values({ id: updateId, ...data } as any);
  
  // Log to case history
  if (data.caseId) {
    await createCaseHistory({
      caseId: data.caseId as string,
      userId: data.createdBy as string,
      action: "updated",
      notes: `Case update added: ${data.title}`,
    });
  }
  
  return updateId;
}

export async function updateCaseUpdate(updateId: string, firmId: string, updates: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseUpdates } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  await db.update(caseUpdates).set(updates).where(and(eq(caseUpdates.id, updateId), eq(caseUpdates.firmId, firmId)));
}

export async function deleteCaseUpdate(updateId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { caseUpdates } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");
  
  await db.delete(caseUpdates).where(and(eq(caseUpdates.id, updateId), eq(caseUpdates.firmId, firmId)));
}



/**
 * Get related cases (parent, siblings, and children)
 * This creates a complete family tree view from any case
 */
export async function getRelatedCases(firmId: string, caseId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  const { and, or, ne } = await import("drizzle-orm");
  
  // First, get the current case to find its parent
  const currentCase = await db
    .select()
    .from(cases)
    .where(and(eq(cases.firmId, firmId), eq(cases.id, caseId)))
    .limit(1);
  
  if (!currentCase || currentCase.length === 0) {
    return [];
  }
  
  const parentId = currentCase[0].parentCaseId;
  const groupId = currentCase[0].relatedCaseGroupId;
  const relatedCases: any[] = [];
  const seenIds = new Set<string>([caseId]); // Track IDs to avoid duplicates
  
  // If this case has a parent, fetch the parent and all siblings
  if (parentId) {
    // Get the parent case
    const parent = await db
      .select()
      .from(cases)
      .where(and(eq(cases.firmId, firmId), eq(cases.id, parentId)))
      .limit(1);
    
    if (parent && parent.length > 0 && !seenIds.has(parent[0].id)) {
      relatedCases.push(parent[0]);
      seenIds.add(parent[0].id);
    }
    
    // Get all siblings (cases with the same parent, excluding current case)
    const siblings = await db
      .select()
      .from(cases)
      .where(and(
        eq(cases.firmId, firmId),
        eq(cases.parentCaseId, parentId),
        ne(cases.id, caseId)
      ));
    
    for (const sibling of siblings) {
      if (!seenIds.has(sibling.id)) {
        relatedCases.push(sibling);
        seenIds.add(sibling.id);
      }
    }
  }
  
  // Get all children (cases that have this case as parent)
  const children = await db
    .select()
    .from(cases)
    .where(and(eq(cases.firmId, firmId), eq(cases.parentCaseId, caseId)));
  
  for (const child of children) {
    if (!seenIds.has(child.id)) {
      relatedCases.push(child);
      seenIds.add(child.id);
    }
  }
  
  // If this case is part of a related case group, fetch all cases in the group
  if (groupId) {
    const groupedCases = await db
      .select()
      .from(cases)
      .where(and(
        eq(cases.firmId, firmId),
        eq(cases.relatedCaseGroupId, groupId),
        ne(cases.id, caseId)
      ));
    
    for (const groupedCase of groupedCases) {
      if (!seenIds.has(groupedCase.id)) {
        relatedCases.push(groupedCase);
        seenIds.add(groupedCase.id);
      }
    }
  }
  
  return relatedCases;
}

/**
 * Create a linked case (appeal, execution, cassation, etc.)
 */
export async function createLinkedCase(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { cases } = await import("../drizzle/schema");
  
  // First, get the parent case to inherit details
  const parentCase = await getCase(data.parentCaseId as string);
  if (!parentCase) {
    throw new Error("Parent case not found");
  }
  
  const caseId = `case_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Inherit fields from parent case, but allow overrides
  const caseData = {
    id: caseId,
    firmId: data.firmId as string,
    clientId: parentCase.clientId, // Inherit clientId from parent case
    parentCaseId: data.parentCaseId as string,
    relationshipType: data.relationshipType as string,
    caseNumber: data.caseNumber && (data.caseNumber as string).trim() !== '' ? data.caseNumber as string : null,
    caseYear: data.caseYear as number || new Date().getFullYear(),
    title: data.title as string,
    description: data.description as string || parentCase.description,
    caseType: data.caseType as string,
    priority: data.priority as string || parentCase.priority,
    // Inherit client details unless overridden
    clientName: data.clientName as string || parentCase.clientName,
    clientType: data.clientType as string || parentCase.clientType,
    clientPhone: data.clientPhone as string || parentCase.clientPhone,
    clientEmail: data.clientEmail as string || parentCase.clientEmail,
    clientAddress: data.clientAddress as string || parentCase.clientAddress,
    // Inherit opposing party unless overridden
    opposingParty: data.opposingParty as string || parentCase.opposingParty,
    opposingPartyPhone: data.opposingPartyPhone as string || parentCase.opposingPartyPhone,
    opposingPartyEmail: data.opposingPartyEmail as string || parentCase.opposingPartyEmail,
    opposingPartyAddress: data.opposingPartyAddress as string || parentCase.opposingPartyAddress,
    court: data.court as string || parentCase.court,
    judge: data.judge as string,
    filingDate: data.filingDate as Date,
    assignedTo: data.assignedTo as string || parentCase.assignedTo,
    createdBy: data.createdBy as string,
    status: "active" as const,
  };
  
  await db.insert(cases).values(caseData as any);
  
  // Log case creation in history
  await createCaseHistory({
    caseId,
    userId: data.createdBy as string,
    action: "created",
    notes: `Linked case created from case #${parentCase.caseNumber} (${data.relationshipType})`,
  });
  
  // Also log in parent case history
  await createCaseHistory({
    caseId: data.parentCaseId as string,
    userId: data.createdBy as string,
    action: "updated",
    notes: `${data.relationshipType} case #${data.caseNumber} created`,
  });
  
  return caseId;
}



/**
 * ============================================================================
 * CLIENT MANAGEMENT FUNCTIONS
 * ============================================================================
 */

/**
 * Get client statistics for a firm
 */
export async function getClientStatistics(firmId: string) {
  const db = await getDb();  
  if (!db) throw new Error("Database not available");

  const { clients, cases } = await import("../drizzle/schema");
  const { eq, and, count, sql } = await import("drizzle-orm");

  // Get total clients
  const totalResult = await db
    .select({ count: count() })
    .from(clients)
    .where(eq(clients.firmId, firmId));
  const total = totalResult[0]?.count || 0;

  // Get active clients
  const activeResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.status, "active")));
  const active = activeResult[0]?.count || 0;

  // Get inactive clients
  const inactiveResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.status, "inactive")));
  const inactive = inactiveResult[0]?.count || 0;

  // Get blocked clients
  const blockedResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.status, "blocked")));
  const blocked = blockedResult[0]?.count || 0;

  // Get client type breakdown
  const individualResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.clientType, "individual")));
  const individual = individualResult[0]?.count || 0;

  const companyResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.clientType, "company")));
  const company = companyResult[0]?.count || 0;

  const governmentResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.clientType, "government")));
  const government = governmentResult[0]?.count || 0;

  const organizationResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(eq(clients.firmId, firmId), eq(clients.clientType, "organization")));
  const organization = organizationResult[0]?.count || 0;

  // Get clients with active cases
  const clientsWithCasesResult = await db
    .select({ count: sql<number>`COUNT(DISTINCT ${clients.id})` })
    .from(clients)
    .leftJoin(cases, eq(cases.clientId, clients.id))
    .where(and(
      eq(clients.firmId, firmId),
      eq(cases.status, "active")
    ));
  const withActiveCases = Number(clientsWithCasesResult[0]?.count) || 0;

  // Get new clients this month
  const firstDayOfMonth = new Date();
  firstDayOfMonth.setDate(1);
  firstDayOfMonth.setHours(0, 0, 0, 0);

  const newThisMonthResult = await db
    .select({ count: count() })
    .from(clients)
    .where(and(
      eq(clients.firmId, firmId),
      sql`${clients.createdAt} >= ${firstDayOfMonth}`
    ));
  const newThisMonth = newThisMonthResult[0]?.count || 0;

  return {
    total,
    active,
    inactive,
    blocked,
    byType: {
      individual,
      company,
      government,
      organization,
    },
    withActiveCases,
    newThisMonth,
  };
}

/**
 * Get all clients for a firm with optional filters
 */
export async function getClients(
  firmId: string,
  filters: {
    status?: "active" | "inactive" | "blocked";
    clientType?: "individual" | "company" | "government" | "organization";
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clients, cases } = await import("../drizzle/schema");
  const { and, or, like, desc, sql, count } = await import("drizzle-orm");

  const conditions = [eq(clients.firmId, firmId)];

  if (filters.status) {
    conditions.push(eq(clients.status, filters.status));
  }

  if (filters.clientType) {
    conditions.push(eq(clients.clientType, filters.clientType));
  }

  if (filters.search) {
    const searchPattern = `%${filters.search}%`;
    conditions.push(
      or(
        like(clients.name, searchPattern),
        like(clients.clientNumber, searchPattern),
        like(clients.email, searchPattern),
        like(clients.phone, searchPattern)
      )!
    );
  }

  // Get clients
  const clientsList = await db
    .select()
    .from(clients)
    .where(and(...conditions))
    .orderBy(desc(clients.createdAt))
    .limit(filters.limit || 50)
    .offset(filters.offset || 0);

  // Get case counts for each client
  const clientsWithCounts = await Promise.all(
    clientsList.map(async (client) => {
      const caseCountResult = await db
        .select({ count: sql<number>`COUNT(*)` })
        .from(cases)
        .where(eq(cases.clientId, client.id));
      
      return {
        ...client,
        caseCount: Number(caseCountResult[0]?.count || 0),
      };
    })
  );

  return clientsWithCounts;
}

/**
 * Get a single client by ID
 */
export async function getClient(clientId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clients } = await import("../drizzle/schema");
  // Support both internal ID and clientNumber
  const result = await db.select().from(clients).where(
    clientId.startsWith('CL-') ? eq(clients.clientNumber, clientId) : eq(clients.id, clientId)
  ).limit(1);
  return result.length > 0 ? result[0] : null;
}

/**
 * Create a new client
 */
export async function createClient(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clients } = await import("../drizzle/schema");
  const clientId = `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Generate client number if not provided
  if (!data.clientNumber) {
    const count = await db.select().from(clients).where(eq(clients.firmId, data.firmId as string));
    data.clientNumber = `CL-${String(count.length + 1).padStart(5, "0")}`;
  }

  await db.insert(clients).values({ id: clientId, ...data } as any);

  return clientId;
}

/**
 * Update a client
 */
export async function updateClient(
  clientId: string,
  firmId: string,
  updates: Record<string, unknown>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clients } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  // Verify client belongs to firm
  const client = await getClient(clientId);
  if (!client || client.firmId !== firmId) {
    throw new Error("Client not found");
  }

  await db.update(clients).set(updates).where(and(eq(clients.id, clientId), eq(clients.firmId, firmId)));
}

/**
 * Delete a client
 */
export async function deleteClient(clientId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clients } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  // Verify client belongs to firm
  const client = await getClient(clientId);
  if (!client || client.firmId !== firmId) {
    throw new Error("Client not found");
  }

  await db.delete(clients).where(and(eq(clients.id, clientId), eq(clients.firmId, firmId)));
}

/**
 * Get client documents
 */
export async function getClientDocuments(clientId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clientDocuments } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");

  const result = await db
    .select()
    .from(clientDocuments)
    .where(eq(clientDocuments.clientId, clientId))
    .orderBy(desc(clientDocuments.createdAt));

  return result;
}

/**
 * Create client document
 */
export async function createClientDocument(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clientDocuments } = await import("../drizzle/schema");
  const documentId = `clientdoc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await db.insert(clientDocuments).values({ id: documentId, ...data } as any);

  return documentId;
}

/**
 * Delete client document
 */
export async function deleteClientDocument(documentId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clientDocuments } = await import("../drizzle/schema");

  await db
    .delete(clientDocuments)
    .where(and(
      eq(clientDocuments.id, documentId),
      eq(clientDocuments.firmId, firmId)
    ));
}

/**
 * ============================================================================
 * GENERAL WORK FUNCTIONS
 * ============================================================================
 */

/**
 * Get all general work items for a firm with optional filters
 */
export async function getGeneralWork(
  firmId: string,
  filters: {
    status?: "pending" | "in_progress" | "completed" | "cancelled";
    workType?: string;
    clientId?: string;
    assignedTo?: string;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork, clients } = await import("../drizzle/schema");
  const { and, or, like, desc } = await import("drizzle-orm");

  const conditions = [eq(generalWork.firmId, firmId)];

  if (filters.status) {
    conditions.push(eq(generalWork.status, filters.status));
  }

  if (filters.workType) {
    conditions.push(eq(generalWork.workType, filters.workType as any));
  }

  if (filters.clientId) {
    conditions.push(eq(generalWork.clientId, filters.clientId));
  }

  if (filters.assignedTo) {
    conditions.push(eq(generalWork.assignedTo, filters.assignedTo));
  }

  if (filters.search) {
    const searchPattern = `%${filters.search}%`;
    conditions.push(
      or(
        like(generalWork.title, searchPattern),
        like(generalWork.workNumber, searchPattern),
        like(generalWork.description, searchPattern)
      )!
    );
  }

  const result = await db
    .select({
      id: generalWork.id,
      firmId: generalWork.firmId,
      clientId: generalWork.clientId,
      clientName: clients.name,
      workNumber: generalWork.workNumber,
      title: generalWork.title,
      description: generalWork.description,
      workType: generalWork.workType,
      status: generalWork.status,
      priority: generalWork.priority,
      fee: generalWork.fee,
      paid: generalWork.paid,
      paymentStatus: generalWork.paymentStatus,
      startDate: generalWork.startDate,
      completionDate: generalWork.completionDate,
      dueDate: generalWork.dueDate,
      assignedTo: generalWork.assignedTo,
      createdBy: generalWork.createdBy,
      createdAt: generalWork.createdAt,
      updatedAt: generalWork.updatedAt,
    })
    .from(generalWork)
    .leftJoin(clients, eq(generalWork.clientId, clients.id))
    .where(and(...conditions))
    .orderBy(desc(generalWork.createdAt))
    .limit(filters.limit || 50)
    .offset(filters.offset || 0);

  return result;
}

/**
 * Get a single general work item by ID
 */
export async function getGeneralWorkItem(workId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork, clients } = await import("../drizzle/schema");

  const result = await db
    .select({
      id: generalWork.id,
      firmId: generalWork.firmId,
      clientId: generalWork.clientId,
      clientName: clients.name,
      workNumber: generalWork.workNumber,
      title: generalWork.title,
      description: generalWork.description,
      workType: generalWork.workType,
      status: generalWork.status,
      priority: generalWork.priority,
      fee: generalWork.fee,
      paid: generalWork.paid,
      paymentStatus: generalWork.paymentStatus,
      startDate: generalWork.startDate,
      completionDate: generalWork.completionDate,
      dueDate: generalWork.dueDate,
      assignedTo: generalWork.assignedTo,
      createdBy: generalWork.createdBy,
      createdAt: generalWork.createdAt,
      updatedAt: generalWork.updatedAt,
    })
    .from(generalWork)
    .leftJoin(clients, eq(generalWork.clientId, clients.id))
    .where(eq(generalWork.id, workId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

/**
 * Create a new general work item
 */
export async function createGeneralWork(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork } = await import("../drizzle/schema");
  const workId = `work_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Generate work number if not provided
  if (!data.workNumber) {
    const count = await db.select().from(generalWork).where(eq(generalWork.firmId, data.firmId as string));
    data.workNumber = `WK-${String(count.length + 1).padStart(5, "0")}`;
  }

  await db.insert(generalWork).values({ id: workId, ...data } as any);

  return workId;
}

/**
 * Update a general work item
 */
export async function updateGeneralWork(
  workId: string,
  firmId: string,
  updates: Record<string, unknown>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  // Verify work belongs to firm
  const work = await getGeneralWorkItem(workId);
  if (!work || work.firmId !== firmId) {
    throw new Error("Work item not found");
  }

  await db.update(generalWork).set(updates).where(and(eq(generalWork.id, workId), eq(generalWork.firmId, firmId)));
}

/**
 * Delete a general work item
 */
export async function deleteGeneralWork(workId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  // Verify work belongs to firm
  const work = await getGeneralWorkItem(workId);
  if (!work || work.firmId !== firmId) {
    throw new Error("Work item not found");
  }

  await db.delete(generalWork).where(and(eq(generalWork.id, workId), eq(generalWork.firmId, firmId)));
}

/**
 * Get general work documents
 */
export async function getGeneralWorkDocuments(workId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWorkDocuments } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");

  const result = await db
    .select()
    .from(generalWorkDocuments)
    .where(eq(generalWorkDocuments.workId, workId))
    .orderBy(desc(generalWorkDocuments.createdAt));

  return result;
}

/**
 * Create general work document
 */
export async function createGeneralWorkDocument(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWorkDocuments } = await import("../drizzle/schema");
  const documentId = `workdoc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await db.insert(generalWorkDocuments).values({ id: documentId, ...data } as any);

  return documentId;
}

/**
 * Delete general work document
 */
export async function deleteGeneralWorkDocument(documentId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWorkDocuments } = await import("../drizzle/schema");

  await db
    .delete(generalWorkDocuments)
    .where(and(
      eq(generalWorkDocuments.id, documentId),
      eq(generalWorkDocuments.firmId, firmId)
    ));
}

/**
 * Get client's cases
 */
export async function getClientCases(clientId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { cases } = await import("../drizzle/schema");
  const { and, desc } = await import("drizzle-orm");

  const result = await db
    .select()
    .from(cases)
    .where(and(eq(cases.clientId, clientId), eq(cases.firmId, firmId)))
    .orderBy(desc(cases.createdAt));

  return result;
}

/**
 * Get client's general work
 */
export async function getClientWork(clientId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { generalWork } = await import("../drizzle/schema");
  const { and, desc } = await import("drizzle-orm");

  const result = await db
    .select()
    .from(generalWork)
    .where(and(eq(generalWork.clientId, clientId), eq(generalWork.firmId, firmId)))
    .orderBy(desc(generalWork.createdAt));

  return result;
}


/**
 * Reminders Management
 */

/**
 * Get all active reminders for a firm
 */
export async function getReminders(firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { reminders } = await import("../drizzle/schema");
  const { and, desc, or, isNull, gt, sql } = await import("drizzle-orm");
  const { cases } = await import("../drizzle/schema");

  const result = await db
    .select({
      id: reminders.id,
      firmId: reminders.firmId,
      reminderType: reminders.reminderType,
      relatedEntityType: reminders.relatedEntityType,
      relatedEntityId: reminders.relatedEntityId,
      title: reminders.title,
      message: reminders.message,
      dueDate: reminders.dueDate,
      priority: reminders.priority,
      status: reminders.status,
      snoozedUntil: reminders.snoozedUntil,
      expiresAt: reminders.expiresAt,
      metadata: reminders.metadata,
      isAutoGenerated: reminders.isAutoGenerated,
      createdBy: reminders.createdBy,
      createdAt: reminders.createdAt,
      caseNumber: cases.caseNumber,
      caseYear: cases.caseYear,
      caseType: cases.caseType,
      caseId: cases.id,
    })
    .from(reminders)
    .leftJoin(cases, and(
      eq(reminders.relatedEntityType, "case"),
      eq(reminders.relatedEntityId, cases.id)
    ))
    .where(
      and(
        eq(reminders.firmId, firmId),
        or(
          eq(reminders.status, "active"),
          eq(reminders.status, "completed"),
          eq(reminders.status, "dismissed"),
          and(
            eq(reminders.status, "snoozed"),
            or(
              isNull(reminders.snoozedUntil),
              sql`${reminders.snoozedUntil} <= NOW()`
            )
          )
        ),
        or(
          isNull(reminders.expiresAt),
          sql`${reminders.expiresAt} > NOW()`
        )
      )
    )
    .orderBy(desc(reminders.dueDate));

  return result;
}

/**
 * Create a new reminder
 */
export async function createReminder(data: {
  firmId: string;
  reminderType: "judgment_appeal" | "document_expiry" | "hearing" | "deadline" | "custom";
  relatedEntityType?: "case" | "client" | "event" | "document";
  relatedEntityId?: string;
  title: string;
  message: string;
  dueDate: Date;
  priority?: "low" | "medium" | "high" | "urgent";
  expiresAt?: Date;
  metadata?: any;
  createdBy?: string;
  isAutoGenerated: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { reminders } = await import("../drizzle/schema");
  const { nanoid } = await import("nanoid");

  const reminderId = `reminder_${Date.now()}_${nanoid(10)}`;

  await db.insert(reminders).values({
    id: reminderId,
    ...data,
  });

  return reminderId;
}

/**
 * Update reminder status
 */
export async function updateReminderStatus(
  reminderId: string,
  firmId: string,
  status: string,
  snoozedUntil?: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { reminders } = await import("../drizzle/schema");

  await db
    .update(reminders)
    .set({
      status: status as any,
      snoozedUntil,
      updatedAt: new Date(),
    })
    .where(and(eq(reminders.id, reminderId), eq(reminders.firmId, firmId)));
}

/**
 * Extend reminder expiry date
 */
export async function extendReminder(
  reminderId: string,
  firmId: string,
  newExpiryDate: Date
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { reminders } = await import("../drizzle/schema");

  await db
    .update(reminders)
    .set({
      expiresAt: newExpiryDate,
      updatedAt: new Date(),
    })
    .where(and(eq(reminders.id, reminderId), eq(reminders.firmId, firmId)));
}

/**
 * Delete a reminder
 */
export async function deleteReminder(reminderId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { reminders } = await import("../drizzle/schema");

  await db
    .delete(reminders)
    .where(and(eq(reminders.id, reminderId), eq(reminders.firmId, firmId)));
}

/**
 * Auto-create judgment appeal reminder when a judgment is issued
 */
export async function createJudgmentReminder(
  caseId: string,
  firmId: string,
  judgmentDate: Date,
  caseTitle: string,
  appealPeriodDays: number = 30
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get firm settings for advance notice days
  const { firms } = await import("../drizzle/schema");
  const firmSettings = await db
    .select({ reminderAdvanceNoticeDays: firms.reminderAdvanceNoticeDays })
    .from(firms)
    .where(eq(firms.id, firmId))
    .limit(1);
  
  const advanceNoticeDays = firmSettings[0]?.reminderAdvanceNoticeDays || 7;

  // Calculate expiry date (appealPeriodDays from judgment)
  const expiresAt = new Date(judgmentDate);
  expiresAt.setDate(expiresAt.getDate() + appealPeriodDays);

  // Calculate due date (configurable days before expiry as a warning)
  const dueDate = new Date(expiresAt);
  dueDate.setDate(dueDate.getDate() - advanceNoticeDays);

  return await createReminder({
    firmId,
    reminderType: "judgment_appeal",
    relatedEntityType: "case",
    relatedEntityId: caseId,
    title: `Appeal Deadline: ${caseTitle}`,
    message: `We noticed that the judgment was issued on ${judgmentDate.toLocaleDateString()} and you may need to appeal. The appeal period expires in ${appealPeriodDays} days.`,
    dueDate,
    priority: "high",
    expiresAt,
    metadata: {
      judgmentDate: judgmentDate.toISOString(),
      actualDeadline: expiresAt.toISOString(),
      caseId,
    },
    isAutoGenerated: true,
  });
}

/**
 * Auto-create document expiry reminder
 */
export async function createDocumentExpiryReminder(
  clientId: string,
  firmId: string,
  documentType: string,
  expiryDate: Date,
  clientName: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Get firm settings for advance notice days
  const { firms } = await import("../drizzle/schema");
  const firmSettings = await db
    .select({ reminderAdvanceNoticeDays: firms.reminderAdvanceNoticeDays })
    .from(firms)
    .where(eq(firms.id, firmId))
    .limit(1);
  
  const advanceNoticeDays = firmSettings[0]?.reminderAdvanceNoticeDays || 7;

  // Set due date to configurable days before expiry
  const dueDate = new Date(expiryDate);
  dueDate.setDate(dueDate.getDate() - advanceNoticeDays);

  return await createReminder({
    firmId,
    reminderType: "document_expiry",
    relatedEntityType: "client",
    relatedEntityId: clientId,
    title: `${documentType} Expiring: ${clientName}`,
    message: `The ${documentType} for client ${clientName} will expire on ${expiryDate.toLocaleDateString()}. Please renew it before the expiry date.`,
    dueDate,
    priority: "medium",
    expiresAt: expiryDate,
    metadata: {
      documentType,
      expiryDate: expiryDate.toISOString(),
      actualDeadline: expiryDate.toISOString(),
      clientId,
    },
    isAutoGenerated: true,
  });
}



// ============================================================================
// Draft Assistant Documents
// ============================================================================

export async function createDraftDocument(data: {
  id: string;
  firmId: string;
  uploadedBy: string;
  filename: string;
  originalFilename: string;
  fileType: string;
  fileSize: number;
  s3Key: string;
  s3Url: string;
  description?: string;
  tags?: string[];
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { draftDocuments } = await import("../drizzle/schema");
  
  try {
    // Use raw SQL to avoid Drizzle ORM issues with default values
    const { sql } = await import("drizzle-orm");
    
    await db.execute(sql`
      INSERT INTO draft_documents (
        id, firmId, uploadedBy, filename, originalFilename,
        fileType, fileSize, s3Key, s3Url, description, tags, uploadedAt
      ) VALUES (
        ${data.id},
        ${data.firmId},
        ${data.uploadedBy},
        ${data.filename},
        ${data.originalFilename},
        ${data.fileType},
        ${data.fileSize},
        ${data.s3Key},
        ${data.s3Url},
        ${data.description || null},
        ${data.tags && data.tags.length > 0 ? JSON.stringify(data.tags) : null},
        NOW()
      )
    `);
    
    console.log('[DB] Draft document created successfully:', data.id);
  } catch (error: any) {
    console.error('[DB] Failed to create draft document:', error);
    console.error('[DB] Error details:', {
      message: error.message,
      code: error.code,
      errno: error.errno,
      sql: error.sql,
      sqlMessage: error.sqlMessage,
    });
    throw error;
  }
}

export async function getDraftDocuments(firmId: string, uploadedBy?: string) {
  const db = await getDb();
  if (!db) return [];

  const { draftDocuments } = await import("../drizzle/schema");
  
  console.log('[DB] Getting draft documents for firmId:', firmId, 'uploadedBy:', uploadedBy);
  
  const conditions = [eq(draftDocuments.firmId, firmId)];
  if (uploadedBy) {
    conditions.push(eq(draftDocuments.uploadedBy, uploadedBy));
  }
  
  const docs = await db
    .select()
    .from(draftDocuments)
    .where(and(...conditions))
    .orderBy(desc(draftDocuments.uploadedAt));
  
  console.log('[DB] Found', docs.length, 'draft documents');
  
  return docs.map(doc => ({
    ...doc,
    tags: doc.tags ? JSON.parse(doc.tags as string) : [],
  }));
}

export async function deleteDraftDocument(id: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { draftDocuments } = await import("../drizzle/schema");
  
  // Get document to return s3Key for deletion
  const doc = await db
    .select()
    .from(draftDocuments)
    .where(and(eq(draftDocuments.id, id), eq(draftDocuments.firmId, firmId)))
    .limit(1);

  if (doc.length === 0) {
    throw new Error("Document not found");
  }

  await db
    .delete(draftDocuments)
    .where(and(eq(draftDocuments.id, id), eq(draftDocuments.firmId, firmId)));

  return doc[0];
}



/**
 * ============================================================================
 * CASE EXPENSES FUNCTIONS
 * ============================================================================
 */

/**
 * Get all expenses for a case
 */
export async function getCaseExpenses(caseId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const { desc } = await import("drizzle-orm");

  const result = await db
    .select()
    .from(caseExpenses)
    .where(eq(caseExpenses.caseId, caseId))
    .orderBy(desc(caseExpenses.expenseDate));

  return result;
}

/**
 * Get total expenses for a case
 */
export async function getCaseTotalExpenses(caseId: string): Promise<number> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const { sql } = await import("drizzle-orm");

  const result = await db
    .select({ total: sql<number>`COALESCE(SUM(${caseExpenses.amount}), 0)` })
    .from(caseExpenses)
    .where(eq(caseExpenses.caseId, caseId));

  return result[0]?.total || 0;
}

/**
 * Get total expenses for multiple related cases
 */
export async function getRelatedCasesTotalExpenses(caseIds: string[]): Promise<number> {
  if (caseIds.length === 0) return 0;

  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const { sql, inArray } = await import("drizzle-orm");

  const result = await db
    .select({ total: sql<number>`COALESCE(SUM(${caseExpenses.amount}), 0)` })
    .from(caseExpenses)
    .where(inArray(caseExpenses.caseId, caseIds));

  return result[0]?.total || 0;
}

/**
 * Create a new expense
 */
export async function createCaseExpense(data: Record<string, unknown>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const expenseId = `expense_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  await db.insert(caseExpenses).values({ id: expenseId, ...data } as any);

  return expenseId;
}

/**
 * Update an expense
 */
export async function updateCaseExpense(
  expenseId: string,
  firmId: string,
  updates: Record<string, unknown>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  await db
    .update(caseExpenses)
    .set(updates)
    .where(and(eq(caseExpenses.id, expenseId), eq(caseExpenses.firmId, firmId)));
}

/**
 * Delete an expense
 */
export async function deleteCaseExpense(expenseId: string, firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { caseExpenses } = await import("../drizzle/schema");
  const { and } = await import("drizzle-orm");

  await db
    .delete(caseExpenses)
    .where(and(eq(caseExpenses.id, expenseId), eq(caseExpenses.firmId, firmId)));
}


/**
 * Get notes with upcoming reminders for a firm
 */
export async function getNotesWithReminders(firmId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { notes, cases } = await import("../drizzle/schema");
  const { and, isNotNull, gte, desc } = await import("drizzle-orm");

  const result = await db
    .select({
      id: notes.id,
      caseId: notes.caseId,
      title: notes.title,
      content: notes.content,
      category: notes.category,
      priority: notes.priority,
      reminderDate: notes.reminderDate,
      createdAt: notes.createdAt,
      caseNumber: cases.caseNumber,
      caseYear: cases.caseYear,
      caseTitle: cases.title,
    })
    .from(notes)
    .leftJoin(cases, eq(notes.caseId, cases.id))
    .where(
      and(
        eq(notes.firmId, firmId),
        isNotNull(notes.reminderDate),
        gte(notes.reminderDate, new Date())
      )
    )
    .orderBy(notes.reminderDate)
    .limit(100);

  return result;
}



// ============================================================================
// Subscription Management
// ============================================================================

/**
 * Get user's active subscription
 */
export async function getUserSubscription(userId: string) {
  const db = await getDb();
  if (!db) return null;
  
  const [subscription] = await db
    .select()
    .from(userSubscriptions)
    .where(eq(userSubscriptions.userId, userId))
    .orderBy(desc(userSubscriptions.createdAt))
    .limit(1);

  return subscription || null;
}

/**
 * Create or update subscription
 */
export async function createOrUpdateSubscription(data: {
  userId: string;
  firmId: string;
  planType: "essential" | "professional" | "enterprise";
  status: "trial" | "active" | "past_due" | "canceled" | "expired";
  stripeSubscriptionId: string;
  stripeCustomerId: string;
  startDate: Date;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  trialEndsAt: Date | null;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if subscription already exists
  const existing = await getUserSubscription(data.userId);

  if (existing) {
    // Update existing
    await db
      .update(userSubscriptions)
      .set({
        planType: data.planType,
        status: data.status,
        stripeSubscriptionId: data.stripeSubscriptionId,
        stripeCustomerId: data.stripeCustomerId,
        currentPeriodStart: data.currentPeriodStart,
        currentPeriodEnd: data.currentPeriodEnd,
        trialEndsAt: data.trialEndsAt,
        updatedAt: new Date(),
      })
      .where(eq(userSubscriptions.id, existing.id));

    return existing.id;
  } else {
    // Create new
    const id = nanoid();
    await db.insert(userSubscriptions).values({
      id,
      userId: data.userId,
      firmId: data.firmId,
      planId: `plan_${data.planType}`,
      planType: data.planType,
      status: data.status,
      stripeSubscriptionId: data.stripeSubscriptionId,
      stripeCustomerId: data.stripeCustomerId,
      startDate: data.startDate,
      currentPeriodStart: data.currentPeriodStart,
      currentPeriodEnd: data.currentPeriodEnd,
      trialEndsAt: data.trialEndsAt,
    });

    return id;
  }
}

/**
 * Update subscription
 */
export async function updateSubscription(
  subscriptionId: string,
  data: Partial<{
    status: "trial" | "active" | "past_due" | "canceled" | "expired";
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    canceledAt: Date;
    endedAt: Date;
    lastPaymentDate: Date;
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(userSubscriptions)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(userSubscriptions.id, subscriptionId));
}

/**
 * Update subscription by Stripe subscription ID
 */
export async function updateSubscriptionByStripeId(
  stripeSubscriptionId: string,
  data: Partial<{
    status: "trial" | "active" | "past_due" | "canceled" | "expired";
    currentPeriodStart: Date;
    currentPeriodEnd: Date;
    endedAt: Date;
    lastPaymentDate: Date;
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db
    .update(userSubscriptions)
    .set({
      ...data,
      updatedAt: new Date(),
    })
    .where(eq(userSubscriptions.stripeSubscriptionId, stripeSubscriptionId));
}

/**
 * Create payment history record
 */
export async function createPaymentHistory(data: {
  subscriptionId: string;
  amount: number;
  currency: string;
  status: "pending" | "succeeded" | "failed" | "refunded";
  stripeInvoiceId?: string;
  stripeChargeId?: string;
  receiptUrl?: string;
  failureReason?: string;
  paidAt?: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Get subscription to get userId and firmId
  const [subscription] = await db
    .select()
    .from(userSubscriptions)
    .where(eq(userSubscriptions.stripeSubscriptionId, data.subscriptionId))
    .limit(1);

  if (!subscription) {
    throw new Error("Subscription not found");
  }

  const id = nanoid();
  await db.insert(paymentHistory).values({
    id,
    subscriptionId: subscription.id,
    userId: subscription.userId,
    firmId: subscription.firmId,
    amount: data.amount.toString(),
    currency: data.currency,
    status: data.status,
    stripeInvoiceId: data.stripeInvoiceId,
    stripeChargeId: data.stripeChargeId,
    receiptUrl: data.receiptUrl,
    failureReason: data.failureReason,
    paidAt: data.paidAt,
  });

  return id;
}

/**
 * Update user with Stripe customer ID
 */
export async function updateUser(userId: string, data: { stripeCustomerId?: string }) {
  const db = await getDb();
  if (!db) {
    throw new Error("Database not available");
  }
  
  await db
    .update(users)
    .set(data)
    .where(eq(users.id, userId));
}


/**
 * Get all expiring documents (client + case documents) within the specified days
 */
export async function getExpiringDocuments(firmId: string, daysAhead: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { clientDocuments, caseDocuments, clients, cases } = await import("../drizzle/schema");
  const { and, gte, lte, sql, eq } = await import("drizzle-orm");

  const now = new Date();
  const futureDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

  // Query client documents with expiry dates
  const clientDocs = await db
    .select({
      id: clientDocuments.id,
      fileName: clientDocuments.title,
      documentType: clientDocuments.documentType,
      expiryDate: clientDocuments.expiryDate,
      fileUrl: clientDocuments.fileUrl,
      clientId: clientDocuments.clientId,
      clientName: clients.name,
      clientNumber: clients.clientNumber,
      source: sql<string>`'client'`,
    })
    .from(clientDocuments)
    .leftJoin(clients, eq(clientDocuments.clientId, clients.id))
    .where(
      and(
        eq(clients.firmId, firmId),
        gte(clientDocuments.expiryDate, now),
        lte(clientDocuments.expiryDate, futureDate)
      )
    );

  // Note: Case documents table doesn't have expiryDate field
  // Only client documents (National ID, Passport, Trade License, etc.) have expiry dates

  return {
    clientDocuments: clientDocs,
    caseDocuments: [], // Case documents don't have expiry dates
  };
}
