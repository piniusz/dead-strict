CREATE TABLE `athlete_profile` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `training_blocks` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `training_cycles` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `liftosaur_links` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `exercise_logs` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `body_measurements` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `recovery_logs` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `workouts` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `strength_tests` (
	`owner` text NOT NULL,
	`slot` text NOT NULL,
	`details` text NOT NULL,
	PRIMARY KEY(`owner`, `slot`)
);
--> statement-breakpoint
CREATE TABLE `plan_versions` (
	`owner` text NOT NULL,
	`revision` integer NOT NULL,
	`updated` text NOT NULL,
	`document` text NOT NULL,
	PRIMARY KEY(`owner`, `revision`)
);
