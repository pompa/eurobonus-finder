CREATE TABLE `campaigns` (
	`partner_id` text NOT NULL,
	`market` text NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`logo_url` text,
	`kind` text NOT NULL,
	`base_points` integer NOT NULL,
	`bonus_points` integer,
	`bonus_ends_on` text,
	`domains` text NOT NULL,
	PRIMARY KEY(`partner_id`, `market`)
);
