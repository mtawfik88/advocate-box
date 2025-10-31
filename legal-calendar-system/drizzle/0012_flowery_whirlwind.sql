CREATE TABLE `caseExpenses` (
	`id` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`caseId` varchar(64) NOT NULL,
	`expenseType` enum('court_fees','lawyer_fees','expert_fees','translation_fees','travel_costs','document_fees','filing_fees','service_fees','other') NOT NULL,
	`customExpenseType` varchar(255),
	`amount` decimal(15,2) NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'AED',
	`description` text,
	`expenseDate` timestamp NOT NULL,
	`attachmentId` varchar(64),
	`attachmentUrl` text,
	`createdBy` varchar(64) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `caseExpenses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `expense_firm_idx` ON `caseExpenses` (`firmId`);--> statement-breakpoint
CREATE INDEX `expense_case_idx` ON `caseExpenses` (`caseId`);--> statement-breakpoint
CREATE INDEX `expense_type_idx` ON `caseExpenses` (`expenseType`);--> statement-breakpoint
CREATE INDEX `expense_date_idx` ON `caseExpenses` (`expenseDate`);