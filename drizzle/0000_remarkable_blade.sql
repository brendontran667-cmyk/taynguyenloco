CREATE TABLE `metrics` (
	`key` text PRIMARY KEY NOT NULL,
	`hits` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `entries` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`author` text NOT NULL,
	`ref` text DEFAULT '' NOT NULL,
	`body` text NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `entries_kind` ON `entries` (`kind`,`ref`);--> statement-breakpoint
CREATE INDEX `entries_by_user` ON `entries` (`author`,`kind`);