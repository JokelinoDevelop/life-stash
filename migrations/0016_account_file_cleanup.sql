CREATE TABLE `pending_file_deletes` (
	`household_id` text PRIMARY KEY NOT NULL,
	`verify_after` integer DEFAULT 0 NOT NULL
);
