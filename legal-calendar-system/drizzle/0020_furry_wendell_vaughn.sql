ALTER TABLE `notes` ADD `title` varchar(255);--> statement-breakpoint
ALTER TABLE `notes` ADD `category` enum('general','strategy','research','client_communication','court_notes','evidence','witness_interview','legal_analysis','meeting_notes','todo') DEFAULT 'general';--> statement-breakpoint
ALTER TABLE `notes` ADD `tags` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `color` varchar(7) DEFAULT '#64748b';--> statement-breakpoint
ALTER TABLE `notes` ADD `isPinned` boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `notes` ADD `linkedEventId` varchar(64);--> statement-breakpoint
ALTER TABLE `notes` ADD `attachments` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `checklist` text;--> statement-breakpoint
ALTER TABLE `notes` ADD `priority` enum('low','medium','high','urgent') DEFAULT 'medium';--> statement-breakpoint
CREATE INDEX `note_pinned_idx` ON `notes` (`isPinned`);--> statement-breakpoint
CREATE INDEX `note_category_idx` ON `notes` (`category`);