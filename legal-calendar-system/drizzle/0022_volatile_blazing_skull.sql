CREATE TABLE `paymentHistory` (
	`id` varchar(64) NOT NULL,
	`subscriptionId` varchar(64) NOT NULL,
	`userId` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`amount` decimal(10,2) NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`status` enum('pending','succeeded','failed','refunded') NOT NULL,
	`paymentMethod` varchar(50),
	`stripePaymentIntentId` varchar(255),
	`stripeChargeId` varchar(255),
	`stripeInvoiceId` varchar(255),
	`description` text,
	`failureReason` text,
	`receiptUrl` text,
	`paidAt` timestamp,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `paymentHistory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptionPlans` (
	`id` varchar(64) NOT NULL,
	`planType` enum('essential','professional','enterprise') NOT NULL,
	`name` varchar(100) NOT NULL,
	`description` text,
	`price` decimal(10,2) NOT NULL,
	`currency` varchar(10) NOT NULL DEFAULT 'USD',
	`billingPeriod` enum('monthly','yearly') NOT NULL DEFAULT 'monthly',
	`trialDays` int NOT NULL DEFAULT 14,
	`maxCases` int,
	`maxStorageGB` int,
	`maxUsers` int,
	`hasAdvancedAutomation` boolean NOT NULL DEFAULT false,
	`hasClientPortal` boolean NOT NULL DEFAULT false,
	`hasApiAccess` boolean NOT NULL DEFAULT false,
	`hasPrioritySupport` boolean NOT NULL DEFAULT false,
	`hasDedicatedAccountManager` boolean NOT NULL DEFAULT false,
	`hasCustomIntegrations` boolean NOT NULL DEFAULT false,
	`hasWhiteLabel` boolean NOT NULL DEFAULT false,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscriptionPlans_id` PRIMARY KEY(`id`),
	CONSTRAINT `subscriptionPlans_planType_unique` UNIQUE(`planType`)
);
--> statement-breakpoint
CREATE TABLE `userSubscriptions` (
	`id` varchar(64) NOT NULL,
	`userId` varchar(64) NOT NULL,
	`firmId` varchar(64) NOT NULL,
	`planId` varchar(64) NOT NULL,
	`planType` enum('essential','professional','enterprise') NOT NULL,
	`status` enum('trial','active','past_due','canceled','expired') NOT NULL DEFAULT 'trial',
	`startDate` timestamp NOT NULL,
	`currentPeriodStart` timestamp NOT NULL,
	`currentPeriodEnd` timestamp NOT NULL,
	`trialEndsAt` timestamp,
	`canceledAt` timestamp,
	`endedAt` timestamp,
	`stripeCustomerId` varchar(255),
	`stripeSubscriptionId` varchar(255),
	`stripePaymentMethodId` varchar(255),
	`lastPaymentDate` timestamp,
	`nextPaymentDate` timestamp,
	`createdAt` timestamp DEFAULT (now()),
	`updatedAt` timestamp DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userSubscriptions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `payment_subscription_idx` ON `paymentHistory` (`subscriptionId`);--> statement-breakpoint
CREATE INDEX `payment_user_idx` ON `paymentHistory` (`userId`);--> statement-breakpoint
CREATE INDEX `payment_status_idx` ON `paymentHistory` (`status`);--> statement-breakpoint
CREATE INDEX `subscription_user_idx` ON `userSubscriptions` (`userId`);--> statement-breakpoint
CREATE INDEX `subscription_firm_idx` ON `userSubscriptions` (`firmId`);--> statement-breakpoint
CREATE INDEX `subscription_status_idx` ON `userSubscriptions` (`status`);--> statement-breakpoint
CREATE INDEX `subscription_stripe_customer_idx` ON `userSubscriptions` (`stripeCustomerId`);