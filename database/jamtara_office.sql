-- Database: jamtara_office (Kantor Hukum Jamtara)
-- Kompatibel dengan MariaDB / MySQL di XAMPP

CREATE DATABASE IF NOT EXISTS `jamtara_office`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `jamtara_office`;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `role` ENUM('KEPALA_PENGACARA', 'PENGACARA') NOT NULL DEFAULT 'PENGACARA',
  `title` VARCHAR(160) NOT NULL,
  `nia` VARCHAR(80) NOT NULL,
  `division` VARCHAR(120) NOT NULL,
  `room_id` VARCHAR(64) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `avatar_color` VARCHAR(32) NOT NULL DEFAULT '#1e3a5f',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `lawyer_rooms` (
  `id` VARCHAR(64) NOT NULL,
  `room_number` VARCHAR(32) NOT NULL,
  `name` VARCHAR(180) NOT NULL,
  `division` VARCHAR(120) NOT NULL,
  `owner_id` VARCHAR(64) NOT NULL,
  `description` TEXT NOT NULL,
  `room_password_hash` VARCHAR(255) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_room_number` (`room_number`),
  KEY `idx_room_owner` (`owner_id`),
  CONSTRAINT `fk_room_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legal_cases` (
  `id` VARCHAR(64) NOT NULL,
  `room_id` VARCHAR(64) NOT NULL,
  `case_number` VARCHAR(120) NOT NULL,
  `client_name` VARCHAR(180) NOT NULL,
  `opposing_party` VARCHAR(180) NOT NULL DEFAULT '-',
  `category` VARCHAR(120) NOT NULL,
  `court` VARCHAR(150) NOT NULL,
  `status` VARCHAR(80) NOT NULL,
  `next_hearing_date` VARCHAR(32) NOT NULL DEFAULT '',
  `dispute_value` VARCHAR(80) NOT NULL DEFAULT '-',
  `summary` TEXT NOT NULL,
  `team_members_json` TEXT NOT NULL DEFAULT '[]',
  `updated_by` VARCHAR(160) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_cases_room` (`room_id`),
  CONSTRAINT `fk_cases_room` FOREIGN KEY (`room_id`) REFERENCES `lawyer_rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legal_drafts` (
  `id` VARCHAR(64) NOT NULL,
  `room_id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NULL,
  `title` VARCHAR(220) NOT NULL,
  `doc_type` VARCHAR(100) NOT NULL,
  `legal_basis` TEXT NOT NULL,
  `content` MEDIUMTEXT NOT NULL,
  `evidence_list` TEXT NOT NULL,
  `review_status` ENUM('Draft', 'Menunggu Review', 'Disetujui', 'Revisi') NOT NULL DEFAULT 'Draft',
  `head_lawyer_note` TEXT NOT NULL,
  `author_name` VARCHAR(160) NOT NULL,
  `archived_at` DATETIME NULL,
  `archived_by` VARCHAR(64) NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_drafts_room` (`room_id`),
  KEY `idx_drafts_case` (`case_id`),
  KEY `idx_drafts_archive` (`archived_at`),
  CONSTRAINT `fk_drafts_room` FOREIGN KEY (`room_id`) REFERENCES `lawyer_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_drafts_case` FOREIGN KEY (`case_id`) REFERENCES `legal_cases` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_drafts_archived_by` FOREIGN KEY (`archived_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legal_document_details` (
  `draft_id` VARCHAR(64) NOT NULL,
  `document_number` VARCHAR(120) NOT NULL DEFAULT '',
  `document_date` DATE NOT NULL,
  `access_level` VARCHAR(40) NOT NULL DEFAULT 'Internal Tim Hukum',
  `description` VARCHAR(500) NOT NULL DEFAULT '',
  `original_file_name` VARCHAR(255) NOT NULL,
  `stored_file_name` VARCHAR(80) NOT NULL,
  `file_size` INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`draft_id`),
  CONSTRAINT `fk_document_details_draft` FOREIGN KEY (`draft_id`) REFERENCES `legal_drafts` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `work_logs` (
  `id` VARCHAR(64) NOT NULL,
  `room_id` VARCHAR(64) NOT NULL,
  `case_number` VARCHAR(120) NOT NULL,
  `activity` TEXT NOT NULL,
  `hours` DECIMAL(5,2) NOT NULL DEFAULT 1.00,
  `billable` TINYINT(1) NOT NULL DEFAULT 1,
  `author_name` VARCHAR(160) NOT NULL,
  `work_date` DATE NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_logs_room` (`room_id`),
  CONSTRAINT `fk_logs_room` FOREIGN KEY (`room_id`) REFERENCES `lawyer_rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `court_hearings` (
  `id` VARCHAR(64) NOT NULL,
  `room_id` VARCHAR(64) NOT NULL,
  `case_id` VARCHAR(64) NULL,
  `case_number` VARCHAR(120) NOT NULL DEFAULT '',
  `court` VARCHAR(150) NOT NULL,
  `courtroom` VARCHAR(120) NOT NULL DEFAULT '',
  `agenda` VARCHAR(160) NOT NULL,
  `judge` VARCHAR(180) NOT NULL DEFAULT '',
  `hearing_date` DATE NOT NULL,
  `start_time` TIME NOT NULL,
  `end_time` TIME NOT NULL,
  `attendees_json` TEXT NOT NULL,
  `notes` VARCHAR(500) NOT NULL DEFAULT '',
  `created_by` VARCHAR(160) NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hearings_room_date` (`room_id`, `hearing_date`, `start_time`),
  CONSTRAINT `fk_hearings_room` FOREIGN KEY (`room_id`) REFERENCES `lawyer_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_hearings_case` FOREIGN KEY (`case_id`) REFERENCES `legal_cases` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `meeting_rooms` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `host_name` VARCHAR(160) NOT NULL,
  `host_user_id` VARCHAR(64) NULL,
  `category` VARCHAR(100) NOT NULL,
  `is_confidential` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_meeting_host_user` (`host_user_id`),
  CONSTRAINT `fk_meeting_host_user` FOREIGN KEY (`host_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS `user_sessions` (
  `token` VARCHAR(96) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `unlocked_rooms_json` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` DATETIME NOT NULL,
  PRIMARY KEY (`token`),
  KEY `idx_sessions_user` (`user_id`),
  KEY `idx_sessions_expiry` (`expires_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `office_notifications` (
  `id` VARCHAR(64) NOT NULL,
  `recipient_user_id` VARCHAR(64) NOT NULL,
  `type` VARCHAR(40) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `message` VARCHAR(500) NOT NULL,
  `entity_id` VARCHAR(64) NOT NULL,
  `room_id` VARCHAR(64) NOT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `read_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notifications_recipient_event` (`recipient_user_id`, `type`, `entity_id`),
  KEY `idx_notifications_recipient_unread` (`recipient_user_id`, `is_read`, `created_at`),
  KEY `idx_notifications_created` (`created_at`),
  CONSTRAINT `fk_notifications_recipient` FOREIGN KEY (`recipient_user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_notifications_room` FOREIGN KEY (`room_id`) REFERENCES `lawyer_rooms` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `meeting_participants` (
  `meeting_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `invited_by` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`meeting_id`, `user_id`),
  KEY `idx_meeting_participants_user` (`user_id`),
  CONSTRAINT `fk_meeting_participants_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `meeting_rooms` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_meeting_participants_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_meeting_participants_invited_by` FOREIGN KEY (`invited_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
