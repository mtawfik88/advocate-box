CREATE TABLE `caseHistory` (
	`id` varchar(64) NOT NULL,
	`caseId` varchar(64) NOT NULL,
	`userId` varchar(64) NOT NULL,
	`action` enum('created','updated','status_changed','document_added','note_added','event_scheduled','assigned','closed','reopened') NOT NULL,
	`fieldChanged` varchar(100),
	`oldValue` text,
	`newValue` text,
	`notes` text,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `caseHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `caseUpdates` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`caseId` varchar(64) NOT NULL,
	`updateType` enum('hearing_scheduled','hearing_result','status_change','judgment','settlement','appeal_filed','document_filed','payment_received','deadline_approaching','other') NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text NOT NULL,
	`outcome` text,
	`nextSteps` text,
	`relatedEventId` varchar(64),
	`relatedDocumentId` varchar(64),
	`isImportant` boolean NOT NULL DEFAULT false,
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `caseUpdates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `cases` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`clientId` varchar(64) NOT NULL,
	`caseNumber` varchar(100) NOT NULL,
	`caseYear` int NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`caseType` enum('civil','criminal','commercial','family','labor','administrative','appeal','other') NOT NULL,
	`status` enum('active','pending','closed','archived','appeal') NOT NULL DEFAULT 'active',
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`clientName` varchar(255) NOT NULL,
	`clientType` enum('individual','company','government','organization') DEFAULT 'individual',
	`clientPhone` varchar(50),
	`clientEmail` varchar(320),
	`clientAddress` text,
	`clientCapacity` varchar(100),
	`additionalClients` json,
	`opposingParty` varchar(255),
	`opposingPartyCapacity` varchar(100),
	`opposingPartyPhone` varchar(50),
	`opposingPartyEmail` varchar(320),
	`opposingPartyAddress` text,
	`additionalParties` json,
	`parentCaseId` varchar(64),
	`relationshipType` enum('appeal','execution','related','counterclaim'),
	`poaDocumentId` varchar(64),
	`poaExpiryDate` timestamp,
	`poaReminderSent` boolean NOT NULL DEFAULT false,
	`court` varchar(255),
	`judge` varchar(255),
	`filingDate` timestamp,
	`closedDate` timestamp,
	`assignedTo` varchar(64),
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cases_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clientDocuments` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`clientId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`documentType` enum('national_id','passport','trade_license','tax_certificate','poa','contract','other') NOT NULL,
	`fileUrl` text NOT NULL,
	`fileSize` int,
	`mimeType` varchar(100),
	`expiryDate` timestamp,
	`uploadedBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clientDocuments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`clientNumber` varchar(100) NOT NULL,
	`name` varchar(255) NOT NULL,
	`clientType` enum('individual','company','government','organization') NOT NULL DEFAULT 'individual',
	`phone` varchar(50),
	`email` varchar(320),
	`address` text,
	`city` varchar(100),
	`country` varchar(100),
	`nationalId` varchar(100),
	`passportNumber` varchar(100),
	`tradeLicenseNumber` varchar(100),
	`taxNumber` varchar(100),
	`notes` text,
	`status` enum('active','inactive','blocked') NOT NULL DEFAULT 'active',
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `clients_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `documents` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`caseId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`documentType` enum('contract','evidence','correspondence','court_filing','judgment','poa','trade_license','other') NOT NULL,
	`fileUrl` text NOT NULL,
	`fileSize` int,
	`mimeType` varchar(100),
	`uploadedBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `draft_documents` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`uploadedBy` varchar(64) NOT NULL,
	`filename` varchar(255) NOT NULL,
	`originalFilename` varchar(255) NOT NULL,
	`fileType` varchar(100) NOT NULL,
	`fileSize` int NOT NULL,
	`s3Key` varchar(512) NOT NULL,
	`s3Url` text NOT NULL,
	`description` text,
	`tags` json,
	`uploadedAt` timestamp DEFAULT (now()),
	CONSTRAINT `draft_documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`caseId` varchar(64),
	`title` varchar(500) NOT NULL,
	`description` text,
	`eventType` enum('hearing','meeting','deadline','filing','consultation','appeal','other') NOT NULL,
	`location` varchar(500),
	`startTime` timestamp NOT NULL,
	`endTime` timestamp,
	`allDay` boolean NOT NULL DEFAULT false,
	`reminderMinutes` int DEFAULT 60,
	`reminderSent` boolean NOT NULL DEFAULT false,
	`status` enum('scheduled','completed','cancelled','rescheduled') NOT NULL DEFAULT 'scheduled',
	`attendees` text,
	`createdBy` varchar(64) NOT NULL,
	`assignedTo` varchar(64),
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `firms` (
	`id` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`logo` text,
	`primaryColor` varchar(7) DEFAULT '#1e40af',
	`secondaryColor` varchar(7) DEFAULT '#3b82f6',
	`timezone` varchar(64) NOT NULL DEFAULT 'Asia/Dubai',
	`reminderAdvanceNoticeDays` int NOT NULL DEFAULT 7,
	`address` text,
	`phone` varchar(50),
	`email` varchar(320),
	`licenseNumber` varchar(100),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `firms_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `generalWork` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`clientId` varchar(64) NOT NULL,
	`workNumber` varchar(100) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`workType` enum('consultation','legal_notice','contract_drafting','contract_review','legal_opinion','document_translation','notarization','registration','other') NOT NULL,
	`status` enum('pending','in_progress','completed','cancelled') NOT NULL DEFAULT 'pending',
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`fee` int,
	`paid` int DEFAULT 0,
	`paymentStatus` enum('unpaid','partial','paid') NOT NULL DEFAULT 'unpaid',
	`startDate` timestamp,
	`completionDate` timestamp,
	`dueDate` timestamp,
	`assignedTo` varchar(64),
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `generalWork_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `generalWorkDocuments` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`workId` varchar(64) NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`documentType` enum('contract','notice','opinion','translation','correspondence','other') NOT NULL,
	`fileUrl` text NOT NULL,
	`fileSize` int,
	`mimeType` varchar(100),
	`uploadedBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `generalWorkDocuments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `notes` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`caseId` varchar(64) NOT NULL,
	`content` text NOT NULL,
	`isPrivate` boolean NOT NULL DEFAULT false,
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`reminderType` enum('judgment_appeal','document_expiry','hearing','deadline','custom') NOT NULL,
	`relatedEntityType` enum('case','client','event','document'),
	`relatedEntityId` varchar(64),
	`title` varchar(500) NOT NULL,
	`message` text NOT NULL,
	`dueDate` timestamp NOT NULL,
	`status` enum('active','snoozed','completed','dismissed') NOT NULL DEFAULT 'active',
	`snoozedUntil` timestamp,
	`expiresAt` timestamp,
	`priority` enum('low','medium','high','urgent') NOT NULL DEFAULT 'medium',
	`isAutoGenerated` boolean NOT NULL DEFAULT false,
	`metadata` json,
	`createdBy` varchar(64),
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reminders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`firmId` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`lastSignedIn` timestamp DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `history_case_idx` ON `caseHistory` (`caseId`);--> statement-breakpoint
CREATE INDEX `history_user_idx` ON `caseHistory` (`userId`);--> statement-breakpoint
CREATE INDEX `history_created_idx` ON `caseHistory` (`createdAt`);--> statement-breakpoint
CREATE INDEX `update_firm_idx` ON `caseUpdates` (`firmId`);--> statement-breakpoint
CREATE INDEX `update_case_idx` ON `caseUpdates` (`caseId`);--> statement-breakpoint
CREATE INDEX `update_type_idx` ON `caseUpdates` (`updateType`);--> statement-breakpoint
CREATE INDEX `update_created_idx` ON `caseUpdates` (`createdAt`);--> statement-breakpoint
CREATE INDEX `update_important_idx` ON `caseUpdates` (`isImportant`);--> statement-breakpoint
CREATE INDEX `case_firm_idx` ON `cases` (`firmId`);--> statement-breakpoint
CREATE INDEX `case_client_idx` ON `cases` (`clientId`);--> statement-breakpoint
CREATE INDEX `case_status_idx` ON `cases` (`status`);--> statement-breakpoint
CREATE INDEX `case_assigned_idx` ON `cases` (`assignedTo`);--> statement-breakpoint
CREATE INDEX `case_number_idx` ON `cases` (`caseNumber`);--> statement-breakpoint
CREATE INDEX `case_parent_idx` ON `cases` (`parentCaseId`);--> statement-breakpoint
CREATE INDEX `client_doc_firm_idx` ON `clientDocuments` (`firmId`);--> statement-breakpoint
CREATE INDEX `client_doc_client_idx` ON `clientDocuments` (`clientId`);--> statement-breakpoint
CREATE INDEX `client_doc_type_idx` ON `clientDocuments` (`documentType`);--> statement-breakpoint
CREATE INDEX `client_firm_idx` ON `clients` (`firmId`);--> statement-breakpoint
CREATE INDEX `client_number_idx` ON `clients` (`clientNumber`);--> statement-breakpoint
CREATE INDEX `client_status_idx` ON `clients` (`status`);--> statement-breakpoint
CREATE INDEX `doc_firm_idx` ON `documents` (`firmId`);--> statement-breakpoint
CREATE INDEX `doc_case_idx` ON `documents` (`caseId`);--> statement-breakpoint
CREATE INDEX `draft_doc_firm_idx` ON `draft_documents` (`firmId`);--> statement-breakpoint
CREATE INDEX `draft_doc_uploader_idx` ON `draft_documents` (`uploadedBy`);--> statement-breakpoint
CREATE INDEX `draft_doc_uploaded_at_idx` ON `draft_documents` (`uploadedAt`);--> statement-breakpoint
CREATE INDEX `event_firm_idx` ON `events` (`firmId`);--> statement-breakpoint
CREATE INDEX `event_case_idx` ON `events` (`caseId`);--> statement-breakpoint
CREATE INDEX `event_start_idx` ON `events` (`startTime`);--> statement-breakpoint
CREATE INDEX `event_assigned_idx` ON `events` (`assignedTo`);--> statement-breakpoint
CREATE INDEX `event_reminder_idx` ON `events` (`reminderSent`,`startTime`);--> statement-breakpoint
CREATE INDEX `work_firm_idx` ON `generalWork` (`firmId`);--> statement-breakpoint
CREATE INDEX `work_client_idx` ON `generalWork` (`clientId`);--> statement-breakpoint
CREATE INDEX `work_status_idx` ON `generalWork` (`status`);--> statement-breakpoint
CREATE INDEX `work_assigned_idx` ON `generalWork` (`assignedTo`);--> statement-breakpoint
CREATE INDEX `work_number_idx` ON `generalWork` (`workNumber`);--> statement-breakpoint
CREATE INDEX `work_doc_firm_idx` ON `generalWorkDocuments` (`firmId`);--> statement-breakpoint
CREATE INDEX `work_doc_work_idx` ON `generalWorkDocuments` (`workId`);--> statement-breakpoint
CREATE INDEX `note_firm_idx` ON `notes` (`firmId`);--> statement-breakpoint
CREATE INDEX `note_case_idx` ON `notes` (`caseId`);--> statement-breakpoint
CREATE INDEX `note_created_idx` ON `notes` (`createdAt`);--> statement-breakpoint
CREATE INDEX `reminder_firm_idx` ON `reminders` (`firmId`);--> statement-breakpoint
CREATE INDEX `reminder_type_idx` ON `reminders` (`reminderType`);--> statement-breakpoint
CREATE INDEX `reminder_status_idx` ON `reminders` (`status`);--> statement-breakpoint
CREATE INDEX `reminder_due_date_idx` ON `reminders` (`dueDate`);--> statement-breakpoint
CREATE INDEX `reminder_expires_idx` ON `reminders` (`expiresAt`);--> statement-breakpoint
CREATE INDEX `firm_idx` ON `users` (`firmId`);