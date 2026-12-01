ALTER TABLE `sessions` ADD `last_active_at` text;--> statement-breakpoint
ALTER TABLE `sessions` ADD `lock_enabled` integer DEFAULT false NOT NULL;