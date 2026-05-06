CREATE TABLE `aiResults` (
	`id` int AUTO_INCREMENT NOT NULL,
	`resultId` varchar(64) NOT NULL,
	`guideId` varchar(64) NOT NULL,
	`taskType` enum('guardian-rewrite','structure-guide','risk-check','session-summary') NOT NULL,
	`outputText` text NOT NULL,
	`warnings` json,
	`status` enum('draft','approved') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `aiResults_id` PRIMARY KEY(`id`),
	CONSTRAINT `aiResults_resultId_unique` UNIQUE(`resultId`)
);
--> statement-breakpoint
CREATE TABLE `guardianEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` varchar(64) NOT NULL,
	`guideId` varchar(64) NOT NULL,
	`shareToken` varchar(128) NOT NULL,
	`eventType` enum('COMPLETED','DIFFICULT','QUESTION') NOT NULL,
	`note` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `guardianEvents_id` PRIMARY KEY(`id`),
	CONSTRAINT `guardianEvents_eventId_unique` UNIQUE(`eventId`)
);
--> statement-breakpoint
CREATE TABLE `guides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`guideId` varchar(64) NOT NULL,
	`patientId` varchar(64) NOT NULL,
	`therapistId` varchar(64) NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`steps` json,
	`status` enum('draft','approved','shared') NOT NULL DEFAULT 'draft',
	`shareToken` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`approvedAt` timestamp,
	`sharedAt` timestamp,
	CONSTRAINT `guides_id` PRIMARY KEY(`id`),
	CONSTRAINT `guides_guideId_unique` UNIQUE(`guideId`),
	CONSTRAINT `guides_shareToken_unique` UNIQUE(`shareToken`)
);
--> statement-breakpoint
CREATE TABLE `patients` (
	`id` int AUTO_INCREMENT NOT NULL,
	`patientId` varchar(64) NOT NULL,
	`therapistId` varchar(64) NOT NULL,
	`name` varchar(255) NOT NULL,
	`age` int,
	`diagnosis` varchar(255),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `patients_id` PRIMARY KEY(`id`),
	CONSTRAINT `patients_patientId_unique` UNIQUE(`patientId`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`patientId` varchar(64) NOT NULL,
	`therapistId` varchar(64) NOT NULL,
	`date` timestamp NOT NULL,
	`notes` text NOT NULL,
	`status` enum('draft','completed') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_sessionId_unique` UNIQUE(`sessionId`)
);
--> statement-breakpoint
CREATE TABLE `therapists` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`therapistId` varchar(64) NOT NULL,
	`specialization` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `therapists_id` PRIMARY KEY(`id`),
	CONSTRAINT `therapists_therapistId_unique` UNIQUE(`therapistId`)
);
--> statement-breakpoint
CREATE TABLE `voiceAnalyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`analysisId` varchar(64) NOT NULL,
	`patientId` varchar(64) NOT NULL,
	`therapistId` varchar(64) NOT NULL,
	`audioUrl` varchar(512),
	`transcription` text,
	`segments` json,
	`status` enum('processing','completed','failed') NOT NULL DEFAULT 'processing',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `voiceAnalyses_id` PRIMARY KEY(`id`),
	CONSTRAINT `voiceAnalyses_analysisId_unique` UNIQUE(`analysisId`)
);
--> statement-breakpoint
ALTER TABLE `therapists` ADD CONSTRAINT `therapists_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;