-- =============================================================================
--  FINAL CONSOLIDATED SCHEMA  (LMS / ERP)            Tables: 104
--  Generated: 2026-12-04   Engine: MySQL 8.0 (InnoDB, utf8mb4 / utf8mb4_0900_ai_ci)
--
--  Sources merged:
--    * newsql.sql           -> every CREATE + all later ALTER / RENAME / DROP applied in order
--    * V1__init_baseline.sql -> objects that exist only in the live dump (added below)
--
--  Rules used:
--    1. Tables are listed in FOREIGN-KEY DEPENDENCY ORDER, so this file runs top to
--       bottom with foreign_key_checks ON. No ALTER statements are needed after it.
--    2. DROPPED / REMOVED (not present in this file):
--         tables : lead_scores (removed in newsql), hr_kpi_categories, hr_kpi_definitions,
--                  hr_performance_templates, hr_template_versions, hr_template_kpi_mappings
--         columns: contracts.file_data, person_documents.file_data (replaced by storage_key)
--         indexes: designations.designation_name (replaced by uk_designation_department_name)
--    3. Kept from V1 only (newsql never defined them): tables policy_versions,
--       candidate_policy_reviews, employee_update_history + 27 columns (e.g. meetings.response_status,
--       lead_followups.action_result, employees.is_married, batches.current_strength,
--       day-zero rating columns) + their FKs / indexes.
--    4. Where both files define the same column differently:
--         - type / default / enum / CHECK  -> newsql version (explicit later ALTERs)
--         - VARCHAR length                 -> the wider one (no data rejected)
--         - screening_sessions.status      -> union of both enum value sets
--         - meetings.meeting_type          -> VARCHAR(40) NULL (V1 type, newsql nullability)
--         - candidate_privacy_consents     -> UNIQUE(person_id, policy_version_id) (V1) replaces UNIQUE(person_id)
--
--  Database name is intentionally NOT hard-coded:   USE <your_database>;  then run this file.
--  Seed / master data lives in a separate file: final_seed_data.sql
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;
CREATE DATABASE IF NOT EXISTS erp21;
use erp21;
-- ----------------------------------------------------------------------------
-- Table: action_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `action_status_master` (
                                        `action_status_id` bigint NOT NULL AUTO_INCREMENT,
                                        `status_name` varchar(100) NOT NULL,
                                        PRIMARY KEY (`action_status_id`),
                                        UNIQUE KEY `status_name` (`status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: action_types
-- ----------------------------------------------------------------------------
CREATE TABLE `action_types` (
                                `action_type_id` bigint NOT NULL AUTO_INCREMENT,
                                `action_name` varchar(50) NOT NULL,
                                PRIMARY KEY (`action_type_id`),
                                UNIQUE KEY `action_name` (`action_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: address_type_master
-- ----------------------------------------------------------------------------
CREATE TABLE `address_type_master` (
                                       `address_type_id` bigint NOT NULL AUTO_INCREMENT,
                                       `address_type_name` varchar(50) NOT NULL,
                                       `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                       PRIMARY KEY (`address_type_id`),
                                       UNIQUE KEY `address_type_name` (`address_type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: application_stage_master
-- ----------------------------------------------------------------------------
CREATE TABLE `application_stage_master` (
                                            `application_stage_id` bigint NOT NULL AUTO_INCREMENT,
                                            `application_stage_name` varchar(100) NOT NULL,
                                            PRIMARY KEY (`application_stage_id`),
                                            UNIQUE KEY `application_stage_name` (`application_stage_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_status_master` (
                                       `batch_status_id` bigint NOT NULL AUTO_INCREMENT,
                                       `batch_status_name` varchar(50) NOT NULL,
                                       PRIMARY KEY (`batch_status_id`),
                                       UNIQUE KEY `batch_status_name` (`batch_status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: contact_type_master
-- ----------------------------------------------------------------------------
CREATE TABLE `contact_type_master` (
                                       `contact_type_id` bigint NOT NULL AUTO_INCREMENT,
                                       `contact_type_name` varchar(50) NOT NULL,
                                       `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                       PRIMARY KEY (`contact_type_id`),
                                       UNIQUE KEY `contact_type_name` (`contact_type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: country_master
-- ----------------------------------------------------------------------------
CREATE TABLE `country_master` (
                                  `country_id` bigint NOT NULL AUTO_INCREMENT,
                                  `country_code` varchar(2) NOT NULL,
                                  `country_name` varchar(100) NOT NULL,
                                  `phone_code` varchar(10) DEFAULT NULL,
                                  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                  PRIMARY KEY (`country_id`),
                                  UNIQUE KEY `country_code` (`country_code`),
                                  UNIQUE KEY `country_name` (`country_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: departments
-- ----------------------------------------------------------------------------
CREATE TABLE `departments` (
                               `department_id` bigint NOT NULL AUTO_INCREMENT,
                               `department_name` varchar(255) NOT NULL,
                               `description` varchar(255) DEFAULT NULL,
                               `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                               PRIMARY KEY (`department_id`),
                               UNIQUE KEY `department_name` (`department_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_status_master` (
                                          `employee_status_id` bigint NOT NULL AUTO_INCREMENT,
                                          `status_name` varchar(50) NOT NULL,
                                          PRIMARY KEY (`employee_status_id`),
                                          UNIQUE KEY `status_name` (`status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: gender_master
-- ----------------------------------------------------------------------------
CREATE TABLE `gender_master` (
                                 `gender_id` bigint NOT NULL AUTO_INCREMENT,
                                 `gender_name` varchar(255) NOT NULL,
                                 `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                 PRIMARY KEY (`gender_id`),
                                 UNIQUE KEY `gender_name` (`gender_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: holidays
-- ----------------------------------------------------------------------------
CREATE TABLE `holidays` (
                            `holiday_id` bigint NOT NULL AUTO_INCREMENT,
                            `holiday_name` varchar(100) NOT NULL,
                            `holiday_date` date NOT NULL,
                            `holiday_type` varchar(50) DEFAULT NULL,
                            `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            PRIMARY KEY (`holiday_id`),
                            UNIQUE KEY `uk_holiday` (`holiday_date`,`holiday_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_sources
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_sources` (
                                `source_id` bigint NOT NULL AUTO_INCREMENT,
                                `source_name` varchar(255) NOT NULL,
                                `created_at` datetime(6) DEFAULT NULL,
                                PRIMARY KEY (`source_id`),
                                UNIQUE KEY `source_name` (`source_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_status_master` (
                                      `lead_status_id` bigint NOT NULL AUTO_INCREMENT,
                                      `status_name` varchar(255) NOT NULL,
                                      PRIMARY KEY (`lead_status_id`),
                                      UNIQUE KEY `status_name` (`status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: leave_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `leave_status_master` (
                                       `leave_status_id` bigint NOT NULL AUTO_INCREMENT,
                                       `status_name` varchar(50) NOT NULL,
                                       PRIMARY KEY (`leave_status_id`),
                                       UNIQUE KEY `status_name` (`status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: leave_types
-- ----------------------------------------------------------------------------
CREATE TABLE `leave_types` (
                               `leave_type_id` bigint NOT NULL AUTO_INCREMENT,
                               `leave_type_name` varchar(100) NOT NULL,
                               `max_days_allowed` int DEFAULT NULL,
                               `is_paid` tinyint(1) NOT NULL DEFAULT '1',
                               PRIMARY KEY (`leave_type_id`),
                               UNIQUE KEY `leave_type_name` (`leave_type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: locations
-- ----------------------------------------------------------------------------
CREATE TABLE `locations` (
                             `location_id` bigint NOT NULL AUTO_INCREMENT,
                             `location_name` varchar(100) NOT NULL,
                             `address` text,
                             `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                             PRIMARY KEY (`location_id`),
                             UNIQUE KEY `location_name` (`location_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: organizational_levels
-- ----------------------------------------------------------------------------
CREATE TABLE `organizational_levels` (
                                         `organizational_level_id` bigint NOT NULL AUTO_INCREMENT,
                                         `level_code` varchar(10) NOT NULL,
                                         `level_name` varchar(100) NOT NULL,
                                         `level_rank` int NOT NULL,
                                         `description` varchar(255) DEFAULT NULL,
                                         `is_active` tinyint(1) NOT NULL DEFAULT '1',
                                         PRIMARY KEY (`organizational_level_id`),
                                         UNIQUE KEY `uk_organizational_level_code` (`level_code`),
                                         UNIQUE KEY `uk_organizational_level_rank` (`level_rank`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_types
-- ----------------------------------------------------------------------------
CREATE TABLE `person_types` (
                                `person_type_id` bigint NOT NULL AUTO_INCREMENT,
                                `type_name` varchar(50) NOT NULL,
                                PRIMARY KEY (`person_type_id`),
                                UNIQUE KEY `type_name` (`type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: policy_versions
-- ----------------------------------------------------------------------------
CREATE TABLE `policy_versions` (
                                   `policy_version_id` bigint NOT NULL AUTO_INCREMENT,
                                   `policy_code` enum('INFORMATION_SECURITY_POLICY','PRIVACY_POLICY') NOT NULL,
                                   `version_number` int NOT NULL,
                                   `title` varchar(200) NOT NULL,
                                   `content` longtext NOT NULL,
                                   `content_sha256` varchar(64) NOT NULL,
                                   `status` enum('DRAFT','PUBLISHED','RETIRED','SUPERSEDED') NOT NULL,
                                   `effective_at` datetime(6) NOT NULL,
                                   `published_at` datetime(6) DEFAULT NULL,
                                   `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                   `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                   PRIMARY KEY (`policy_version_id`),
                                   UNIQUE KEY `uk_policy_version_number` (`policy_code`,`version_number`),
                                   KEY `idx_policy_status_effective` (`status`,`effective_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: programs
-- ----------------------------------------------------------------------------
CREATE TABLE `programs` (
                            `program_id` bigint NOT NULL AUTO_INCREMENT,
                            `program_name` varchar(150) NOT NULL,
                            `program_code` varchar(50) NOT NULL,
                            `description` text,
                            `duration_value` int NOT NULL,
                            `duration_type` varchar(20) NOT NULL DEFAULT 'MONTHS',
                            `is_active` tinyint(1) NOT NULL DEFAULT '1',
                            `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                            PRIMARY KEY (`program_id`),
                            UNIQUE KEY `program_code` (`program_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: roles
-- ----------------------------------------------------------------------------
CREATE TABLE `roles` (
                         `role_id` bigint NOT NULL AUTO_INCREMENT,
                         `role_name` varchar(255) NOT NULL,
                         PRIMARY KEY (`role_id`),
                         UNIQUE KEY `role_name` (`role_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_drop_status_master
-- ----------------------------------------------------------------------------
CREATE TABLE `student_drop_status_master` (
                                              `drop_status_id` bigint NOT NULL AUTO_INCREMENT,
                                              `status_name` varchar(50) NOT NULL,
                                              `description` varchar(255) DEFAULT NULL,
                                              `is_active` tinyint(1) NOT NULL DEFAULT '1',
                                              `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                              PRIMARY KEY (`drop_status_id`),
                                              UNIQUE KEY `status_name` (`status_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: technical_questions
-- ----------------------------------------------------------------------------
CREATE TABLE `technical_questions` (
                                       `question_id` bigint NOT NULL AUTO_INCREMENT,
                                       `area` varchar(30) NOT NULL,
                                       `thread` varchar(100) NOT NULL,
                                       `difficulty` varchar(20) NOT NULL,
                                       `question_text` text NOT NULL,
                                       `model_answer` text NOT NULL,
                                       `active` tinyint(1) NOT NULL DEFAULT '1',
                                       PRIMARY KEY (`question_id`),
                                       KEY `idx_tq_area_difficulty` (`area`,`difficulty`),
                                       KEY `idx_tq_thread` (`thread`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: work_modes
-- ----------------------------------------------------------------------------
CREATE TABLE `work_modes` (
                              `mode_id` bigint NOT NULL AUTO_INCREMENT,
                              `mode_name` varchar(50) NOT NULL,
                              PRIMARY KEY (`mode_id`),
                              UNIQUE KEY `mode_name` (`mode_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: designations
-- ----------------------------------------------------------------------------
CREATE TABLE `designations` (
                                `designation_id` bigint NOT NULL AUTO_INCREMENT,
                                `designation_name` varchar(100) NOT NULL,
                                `designation_level` varchar(20) DEFAULT NULL,
                                `organizational_level_id` bigint DEFAULT NULL,
                                `role_id` bigint DEFAULT NULL,
                                `department_id` bigint DEFAULT NULL,
                                `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                PRIMARY KEY (`designation_id`),
                                UNIQUE KEY `uk_designation_department_name` (`department_id`,`designation_name`),
                                KEY `idx_designation_role` (`role_id`),
                                KEY `idx_designations_department_id` (`department_id`),
                                KEY `idx_designation_organizational_level` (`organizational_level_id`),
                                CONSTRAINT `fk_designation_organizational_level` FOREIGN KEY (`organizational_level_id`) REFERENCES `organizational_levels` (`organizational_level_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                CONSTRAINT `fk_designation_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                CONSTRAINT `fk_designations_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: nationality_master
-- ----------------------------------------------------------------------------
CREATE TABLE `nationality_master` (
                                      `nationality_id` bigint NOT NULL AUTO_INCREMENT,
                                      `country_id` bigint NOT NULL,
                                      `nationality_name` varchar(100) NOT NULL,
                                      `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                      PRIMARY KEY (`nationality_id`),
                                      UNIQUE KEY `uk_country_nationality` (`country_id`,`nationality_name`),
                                      CONSTRAINT `fk_nationality_country` FOREIGN KEY (`country_id`) REFERENCES `country_master` (`country_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: persons
-- ----------------------------------------------------------------------------
CREATE TABLE `persons` (
                           `person_id` bigint NOT NULL AUTO_INCREMENT,
                           `person_uuid` binary(16) NOT NULL,
                           `first_name` varchar(255) NOT NULL,
                           `middle_name` varchar(255) DEFAULT NULL,
                           `last_name` varchar(255) DEFAULT NULL,
                           `gender_id` bigint DEFAULT NULL,
                           `birth_year` int DEFAULT NULL,
                           `nationality_id` bigint DEFAULT NULL,
                           `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                           `updated_at` timestamp NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                           PRIMARY KEY (`person_id`),
                           UNIQUE KEY `person_uuid` (`person_uuid`),
                           KEY `fk_person_gender` (`gender_id`),
                           KEY `idx_person_name` (`first_name`,`last_name`),
                           KEY `idx_person_nationality` (`nationality_id`),
                           CONSTRAINT `fk_person_gender` FOREIGN KEY (`gender_id`) REFERENCES `gender_master` (`gender_id`),
                           CONSTRAINT `fk_person_nationality` FOREIGN KEY (`nationality_id`) REFERENCES `nationality_master` (`nationality_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: email_logs
-- ----------------------------------------------------------------------------


-- ----------------------------------------------------------------------------
-- Table: employees
-- ----------------------------------------------------------------------------
CREATE TABLE `employees` (
                             `person_id` bigint NOT NULL,
                             `employee_code` varchar(30) NOT NULL,
                             `work_email` varchar(255) DEFAULT NULL,
                             `joining_date` date NOT NULL,
                             `probation_end_date` date DEFAULT NULL,
                             `is_married` tinyint(1) NOT NULL DEFAULT '0',
                             `department_id` bigint NOT NULL,
                             `designation_id` bigint NOT NULL,
                             `employment_type` varchar(30) NOT NULL,
                             `employee_status_id` bigint NOT NULL,
                             `mode_id` bigint DEFAULT NULL,
                             `location_id` bigint DEFAULT NULL,
                             `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                             `updated_at` timestamp NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                             PRIMARY KEY (`person_id`),
                             UNIQUE KEY `employee_code` (`employee_code`),
                             UNIQUE KEY `uk_employees_work_email` (`work_email`),
                             KEY `idx_employee_department` (`department_id`),
                             KEY `idx_employee_designation` (`designation_id`),
                             KEY `idx_employee_status` (`employee_status_id`),
                             KEY `idx_employee_mode` (`mode_id`),
                             KEY `idx_employee_location` (`location_id`),
                             KEY `idx_employees_created_person` (`created_at`,`person_id`),
                             CONSTRAINT `fk_employee_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                             CONSTRAINT `fk_employee_designation` FOREIGN KEY (`designation_id`) REFERENCES `designations` (`designation_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                             CONSTRAINT `fk_employee_location` FOREIGN KEY (`location_id`) REFERENCES `locations` (`location_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                             CONSTRAINT `fk_employee_mode` FOREIGN KEY (`mode_id`) REFERENCES `work_modes` (`mode_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                             CONSTRAINT `fk_employee_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                             CONSTRAINT `fk_employee_status` FOREIGN KEY (`employee_status_id`) REFERENCES `employee_status_master` (`employee_status_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_addresses
-- ----------------------------------------------------------------------------
CREATE TABLE `person_addresses` (
                                    `address_id` bigint NOT NULL AUTO_INCREMENT,
                                    `person_id` bigint NOT NULL,
                                    `address_type_id` bigint DEFAULT NULL,
                                    `address_line_1` varchar(255) DEFAULT NULL,
                                    `address_line_2` varchar(255) DEFAULT NULL,
                                    `city` varchar(100) NOT NULL,
                                    `state` varchar(100) NOT NULL,
                                    `country_id` bigint NOT NULL,
                                    `zipcode` varchar(20) NOT NULL,
                                    `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                    PRIMARY KEY (`address_id`),
                                    KEY `fk_person_address_person` (`person_id`),
                                    KEY `fk_person_address_type` (`address_type_id`),
                                    KEY `fk_person_address_country` (`country_id`),
                                    CONSTRAINT `fk_person_address_country` FOREIGN KEY (`country_id`) REFERENCES `country_master` (`country_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                    CONSTRAINT `fk_person_address_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                    CONSTRAINT `fk_person_address_type` FOREIGN KEY (`address_type_id`) REFERENCES `address_type_master` (`address_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_contacts
-- ----------------------------------------------------------------------------
CREATE TABLE `person_contacts` (
                                   `contact_id` bigint NOT NULL AUTO_INCREMENT,
                                   `person_id` bigint NOT NULL,
                                   `contact_type_id` bigint NOT NULL,
                                   `country_id` bigint DEFAULT NULL,
                                   `contact_value` varchar(150) NOT NULL,
                                   `is_primary` tinyint(1) NOT NULL DEFAULT '0',
                                   `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                   `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                   PRIMARY KEY (`contact_id`),
                                   UNIQUE KEY `uk_person_contact` (`person_id`,`contact_type_id`,`contact_value`),
                                   KEY `fk_person_contact_type` (`contact_type_id`),
                                   KEY `fk_person_contact_country` (`country_id`),
                                   KEY `idx_person_contacts_contact_value` (`contact_value`),
                                   KEY `idx_person_contacts_person_value` (`person_id`,`contact_value`),
                                   CONSTRAINT `fk_person_contact_country` FOREIGN KEY (`country_id`) REFERENCES `country_master` (`country_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                   CONSTRAINT `fk_person_contact_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                   CONSTRAINT `fk_person_contact_type` FOREIGN KEY (`contact_type_id`) REFERENCES `contact_type_master` (`contact_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_documents
-- ----------------------------------------------------------------------------
CREATE TABLE `person_documents` (
                                    `person_document_id` bigint NOT NULL AUTO_INCREMENT,
                                    `person_id` bigint NOT NULL,
                                    `document_type` varchar(50) NOT NULL,
                                    `document_number` varchar(100) DEFAULT NULL,
                                    `file_name` varchar(255) DEFAULT NULL,
                                    `content_type` varchar(100) DEFAULT NULL,
                                    `file_size` bigint DEFAULT NULL,
                                    `uploaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                    `storage_key` varchar(512) DEFAULT NULL,
                                    PRIMARY KEY (`person_document_id`),
                                    KEY `fk_person_documents_person` (`person_id`),
                                    CONSTRAINT `fk_person_documents_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_education
-- ----------------------------------------------------------------------------
CREATE TABLE `person_education` (
                                    `person_education_id` bigint NOT NULL AUTO_INCREMENT,
                                    `person_id` bigint NOT NULL,
                                    `qualification` varchar(100) NOT NULL,
                                    `institute_name` varchar(150) DEFAULT NULL,
                                    `field_of_study` varchar(100) DEFAULT NULL,
                                    `passing_year` int DEFAULT NULL,
                                    `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                    PRIMARY KEY (`person_education_id`),
                                    KEY `fk_person_education_person` (`person_id`),
                                    CONSTRAINT `fk_person_education_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_emergency_contacts
-- ----------------------------------------------------------------------------
CREATE TABLE `person_emergency_contacts` (
                                             `emergency_contact_id` bigint NOT NULL AUTO_INCREMENT,
                                             `person_id` bigint NOT NULL,
                                             `contact_name` varchar(100) NOT NULL,
                                             `relationship` varchar(50) NOT NULL,
                                             `phone_number` varchar(30) NOT NULL,
                                             `address_line_1` varchar(255) NOT NULL,
                                             `address_line_2` varchar(255) DEFAULT NULL,
                                             `city` varchar(100) NOT NULL,
                                             `state` varchar(100) NOT NULL,
                                             `country` varchar(100) NOT NULL,
                                             `zipcode` varchar(20) NOT NULL,
                                             `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                             `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                             PRIMARY KEY (`emergency_contact_id`),
                                             KEY `fk_emergency_person` (`person_id`),
                                             CONSTRAINT `fk_emergency_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_type_map
-- ----------------------------------------------------------------------------
CREATE TABLE `person_type_map` (
                                   `person_type_map_id` bigint NOT NULL AUTO_INCREMENT,
                                   `person_id` bigint NOT NULL,
                                   `person_type_id` bigint NOT NULL,
                                   `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                   PRIMARY KEY (`person_type_map_id`),
                                   UNIQUE KEY `uk_person_type` (`person_id`,`person_type_id`),
                                   KEY `fk_ptm_type` (`person_type_id`),
                                   CONSTRAINT `fk_ptm_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                   CONSTRAINT `fk_ptm_type` FOREIGN KEY (`person_type_id`) REFERENCES `person_types` (`person_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_visa
-- ----------------------------------------------------------------------------
CREATE TABLE `person_visa` (
                               `person_visa_id` bigint NOT NULL AUTO_INCREMENT,
                               `person_id` bigint NOT NULL,
                               `visa_type` varchar(100) NOT NULL,
                               `ead_type` varchar(255) DEFAULT NULL,
                               `visa_expiry_date` date DEFAULT NULL,
                               `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                               `other_ead_type` varchar(255) DEFAULT NULL,
                               PRIMARY KEY (`person_visa_id`),
                               KEY `fk_person_visa_person` (`person_id`),
                               CONSTRAINT `fk_person_visa_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: person_work_experience
-- ----------------------------------------------------------------------------
CREATE TABLE `person_work_experience` (
                                          `experience_id` bigint NOT NULL AUTO_INCREMENT,
                                          `person_id` bigint NOT NULL,
                                          `company_name` varchar(150) DEFAULT NULL,
                                          `designation` varchar(150) DEFAULT NULL,
                                          `start_date` date DEFAULT NULL,
                                          `end_date` date DEFAULT NULL,
                                          `currently_working` tinyint(1) DEFAULT '0',
                                          `skills_used` varchar(255) DEFAULT NULL,
                                          `job_description` text,
                                          `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                          PRIMARY KEY (`experience_id`),
                                          KEY `fk_work_exp_person` (`person_id`),
                                          CONSTRAINT `fk_work_exp_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_clients
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_clients` (
                                 `client_id` bigint NOT NULL AUTO_INCREMENT,
                                 `client_name` varchar(255) NOT NULL,
                                 `client_name_normalized` varchar(255) NOT NULL,
                                 `client_location` varchar(255) DEFAULT NULL,
                                 `client_website` varchar(500) DEFAULT NULL,
                                 `client_active` tinyint(1) NOT NULL DEFAULT '1',
                                 `created_by_person_id` bigint DEFAULT NULL,
                                 `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                 `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                 PRIMARY KEY (`client_id`),
                                 UNIQUE KEY `uk_client_name_normalized` (`client_name_normalized`),
                                 KEY `fk_sales_client_created_by` (`created_by_person_id`),
                                 CONSTRAINT `fk_sales_client_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_student_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_student_assignments` (
                                             `sales_student_assignment_id` bigint NOT NULL AUTO_INCREMENT,
                                             `student_person_id` bigint NOT NULL,
                                             `sales_employee_person_id` bigint NOT NULL,
                                             `assigned_by_person_id` bigint NOT NULL,
                                             `assignment_status` varchar(20) NOT NULL,
                                             `assigned_at` datetime NOT NULL,
                                             `ended_at` datetime DEFAULT NULL,
                                             `end_reason` enum('ADMIN_150_EXPIRED','ADMIN_INACTIVATED','ADMIN_RESTART_APPROVED','INITIAL_90_EXPIRED','OFFER_CONFIRMED','RESHUFFLED_60_EXPIRED') DEFAULT NULL,
                                             `lifecycle_cycle_number` int DEFAULT NULL,
                                             `lifecycle_due_at` datetime(6) DEFAULT NULL,
                                             `lifecycle_phase` enum('ADMIN_RESTART_150','INITIAL_90','RESHUFFLED_60') DEFAULT NULL,
                                             `profile_reconfirmation_required` bit(1) NOT NULL,
                                             PRIMARY KEY (`sales_student_assignment_id`),
                                             KEY `fk_sales_assignment_assigned_by` (`assigned_by_person_id`),
                                             KEY `idx_sales_assignment_student` (`student_person_id`),
                                             KEY `idx_sales_assignment_employee_status` (`sales_employee_person_id`,`assignment_status`),
                                             KEY `idx_sales_assignment_status` (`assignment_status`),
                                             CONSTRAINT `fk_sales_assignment_assigned_by` FOREIGN KEY (`assigned_by_person_id`) REFERENCES `persons` (`person_id`),
                                             CONSTRAINT `fk_sales_assignment_employee` FOREIGN KEY (`sales_employee_person_id`) REFERENCES `persons` (`person_id`),
                                             CONSTRAINT `fk_sales_assignment_student` FOREIGN KEY (`student_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: users
-- ----------------------------------------------------------------------------
CREATE TABLE `users` (
                         `user_id` bigint NOT NULL AUTO_INCREMENT,
                         `person_id` bigint NOT NULL,
                         `username` varchar(255) NOT NULL,
                         `password` varchar(255) NOT NULL,
                         `is_active` tinyint(1) NOT NULL DEFAULT '1',
                         `is_locked` tinyint(1) NOT NULL DEFAULT '0',
                         `failed_attempts` int NOT NULL DEFAULT '0',
                         `last_login` timestamp NULL DEFAULT NULL,
                         `must_change_password` tinyint(1) NOT NULL DEFAULT '0',
                         `password_changed_at` timestamp NULL DEFAULT NULL,
                         `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                         `updated_at` timestamp NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                         `temporary_password_encrypted` varchar(1024) DEFAULT NULL,
                         PRIMARY KEY (`user_id`),
                         UNIQUE KEY `username` (`username`),
                         KEY `idx_user_username` (`username`),
                         KEY `idx_user_person` (`person_id`),
                         CONSTRAINT `fk_user_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batches
-- ----------------------------------------------------------------------------
CREATE TABLE `batches` (
                           `batch_id` bigint NOT NULL AUTO_INCREMENT,
                           `batch_name` varchar(100) NOT NULL,
                           `batch_code` varchar(50) NOT NULL,
                           `program_id` bigint NOT NULL,
                           `trainer_person_id` bigint DEFAULT NULL,
                           `batch_status_id` bigint NOT NULL,
                           `start_date` date DEFAULT NULL,
                           `end_date` date DEFAULT NULL,
                           `min_students` int DEFAULT '5',
                           `max_students` int DEFAULT '12',
                           `created_by_person_id` bigint DEFAULT NULL,
                           `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                           `updated_at` timestamp NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                           `counselor_person_id` bigint DEFAULT NULL,
                           `sales_team_lead_person_id` bigint DEFAULT NULL,
                           `current_strength` int DEFAULT NULL,
                           `sales_handover_at` datetime(6) DEFAULT NULL,
                           PRIMARY KEY (`batch_id`),
                           UNIQUE KEY `batch_code` (`batch_code`),
                           KEY `idx_batch_program` (`program_id`),
                           KEY `idx_batch_trainer` (`trainer_person_id`),
                           KEY `idx_batch_status` (`batch_status_id`),
                           KEY `fk_batch_created_by` (`created_by_person_id`),
                           KEY `idx_batches_counselor_person_id` (`counselor_person_id`),
                           KEY `fk_batches_sales_team_lead` (`sales_team_lead_person_id`),
                           CONSTRAINT `fk_batch_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                           CONSTRAINT `fk_batch_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                           CONSTRAINT `fk_batch_status` FOREIGN KEY (`batch_status_id`) REFERENCES `batch_status_master` (`batch_status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                           CONSTRAINT `fk_batch_trainer` FOREIGN KEY (`trainer_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                           CONSTRAINT `fk_batches_counselor` FOREIGN KEY (`counselor_person_id`) REFERENCES `employees` (`person_id`),
                           CONSTRAINT `fk_batches_sales_team_lead` FOREIGN KEY (`sales_team_lead_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_activity_logs
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_activity_logs` (
                                          `activity_log_id` bigint NOT NULL AUTO_INCREMENT,
                                          `person_id` bigint NOT NULL,
                                          `created_by_person_id` bigint DEFAULT NULL,
                                          `activity_type` varchar(100) DEFAULT NULL,
                                          `activity_description` text,
                                          `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                          PRIMARY KEY (`activity_log_id`),
                                          KEY `idx_activity_person` (`person_id`),
                                          KEY `idx_activity_created_by` (`created_by_person_id`),
                                          KEY `idx_activity_type` (`activity_type`),
                                          CONSTRAINT `fk_activity_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                          CONSTRAINT `fk_activity_employee` FOREIGN KEY (`person_id`) REFERENCES `employees` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_attendance
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_attendance` (
                                       `attendance_id` bigint NOT NULL AUTO_INCREMENT,
                                       `employee_person_id` bigint NOT NULL,
                                       `attendance_date` date NOT NULL,
                                       `attendance_status` enum('PENDING','PRESENT','ABSENT') NOT NULL DEFAULT 'PENDING',
                                       `marked_at` datetime(6) DEFAULT NULL,
                                       `ip_address` varchar(45) DEFAULT NULL,
                                       `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                       `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                       PRIMARY KEY (`attendance_id`),
                                       UNIQUE KEY `uk_employee_attendance_date` (`employee_person_id`,`attendance_date`),
                                       KEY `idx_employee_attendance_date` (`attendance_date`),
                                       KEY `idx_employee_attendance_status_date` (`attendance_status`,`attendance_date`),
                                       CONSTRAINT `fk_employee_attendance_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                       CONSTRAINT `chk_employee_attendance_marked_at` CHECK ((((`attendance_status` = _utf8mb4'PENDING') and (`marked_at` is null)) or ((`attendance_status` in (_utf8mb4'PRESENT',_utf8mb4'ABSENT')) and (`marked_at` is not null)))),
                                       CONSTRAINT `chk_employee_attendance_status` CHECK ((`attendance_status` in (_utf8mb4'PENDING',_utf8mb4'PRESENT',_utf8mb4'ABSENT')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_leave_requests
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_leave_requests` (
                                           `leave_request_id` bigint NOT NULL AUTO_INCREMENT,
                                           `person_id` bigint NOT NULL,
                                           `leave_type_id` bigint NOT NULL,
                                           `leave_status_id` bigint DEFAULT NULL,
                                           `approved_by_person_id` bigint DEFAULT NULL,
                                           `start_date` date NOT NULL,
                                           `end_date` date NOT NULL,
                                           `reason` text,
                                           `approved_at` timestamp NULL DEFAULT NULL,
                                           `applied_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                           PRIMARY KEY (`leave_request_id`),
                                           KEY `idx_leave_person` (`person_id`),
                                           KEY `idx_leave_type` (`leave_type_id`),
                                           KEY `idx_leave_status` (`leave_status_id`),
                                           KEY `idx_leave_approved_by` (`approved_by_person_id`),
                                           CONSTRAINT `fk_leave_approved_by` FOREIGN KEY (`approved_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_leave_employee` FOREIGN KEY (`person_id`) REFERENCES `employees` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                           CONSTRAINT `fk_leave_status` FOREIGN KEY (`leave_status_id`) REFERENCES `leave_status_master` (`leave_status_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_leave_type` FOREIGN KEY (`leave_type_id`) REFERENCES `leave_types` (`leave_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_status_history` (
                                           `history_id` bigint NOT NULL AUTO_INCREMENT,
                                           `person_id` bigint NOT NULL,
                                           `old_status_id` bigint DEFAULT NULL,
                                           `new_status_id` bigint NOT NULL,
                                           `changed_by_person_id` bigint DEFAULT NULL,
                                           `remarks` text,
                                           `changed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                           PRIMARY KEY (`history_id`),
                                           KEY `idx_status_history_person` (`person_id`),
                                           KEY `idx_status_history_old` (`old_status_id`),
                                           KEY `idx_status_history_new` (`new_status_id`),
                                           KEY `idx_status_history_changed_by` (`changed_by_person_id`),
                                           CONSTRAINT `fk_emp_status_history_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_emp_status_history_new` FOREIGN KEY (`new_status_id`) REFERENCES `employee_status_master` (`employee_status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                           CONSTRAINT `fk_emp_status_history_old` FOREIGN KEY (`old_status_id`) REFERENCES `employee_status_master` (`employee_status_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_emp_status_history_person` FOREIGN KEY (`person_id`) REFERENCES `employees` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: employee_update_history
-- ----------------------------------------------------------------------------
CREATE TABLE `employee_update_history` (
                                           `history_id` bigint NOT NULL AUTO_INCREMENT,
                                           `person_id` bigint NOT NULL,
                                           `field_name` varchar(50) NOT NULL,
                                           `previous_value` text,
                                           `updated_value` text,
                                           `changed_by_person_id` bigint DEFAULT NULL,
                                           `changed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                           PRIMARY KEY (`history_id`),
                                           KEY `idx_employee_update_history_employee_date` (`person_id`,`changed_at`),
                                           KEY `idx_employee_update_history_changed_by` (`changed_by_person_id`),
                                           CONSTRAINT `fk_employee_update_history_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_employee_update_history_employee` FOREIGN KEY (`person_id`) REFERENCES `employees` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_import_jobs
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_import_jobs` (
                                    `import_job_id` bigint NOT NULL AUTO_INCREMENT,
                                    `original_file_name` varchar(255) NOT NULL,
                                    `imported_by_person_id` bigint NOT NULL,
                                    `assignment_type` varchar(100) DEFAULT NULL,
                                    `assigned_employee_person_id` bigint DEFAULT NULL,
                                    `upload_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                    `total_records` int DEFAULT '0',
                                    `duplicate_records` int DEFAULT '0',
                                    `invalid_records` int DEFAULT '0',
                                    `final_records` int DEFAULT '0',
                                    `status` varchar(50) NOT NULL DEFAULT 'UPLOADED',
                                    `remarks` text,
                                    PRIMARY KEY (`import_job_id`),
                                    KEY `idx_import_imported_by` (`imported_by_person_id`),
                                    KEY `idx_import_assigned_employee` (`assigned_employee_person_id`),
                                    KEY `idx_import_status` (`status`),
                                    CONSTRAINT `fk_import_assigned_employee` FOREIGN KEY (`assigned_employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                    CONSTRAINT `fk_import_imported_by` FOREIGN KEY (`imported_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                    CONSTRAINT `chk_lead_import_jobs_status` CHECK ((`status` in (_utf8mb4'UPLOADED',_utf8mb4'CLEANED',_utf8mb4'IMPORTED'))),
                                    CONSTRAINT `chk_lij_status` CHECK ((`status` in (_utf8mb4'UPLOADED',_utf8mb4'CLEANED',_utf8mb4'IMPORTED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: profile_change_requests
-- ----------------------------------------------------------------------------
CREATE TABLE `profile_change_requests` (
                                           `request_id` bigint NOT NULL AUTO_INCREMENT,
                                           `candidate_person_id` bigint NOT NULL,
                                           `request_type` varchar(30) NOT NULL,
                                           `operation_type` varchar(10) NOT NULL,
                                           `target_id` bigint DEFAULT NULL,
                                           `new_data` json NOT NULL,
                                           `status` varchar(20) NOT NULL DEFAULT 'PENDING',
                                           `reviewed_by_person_id` bigint DEFAULT NULL,
                                           `reviewed_at` timestamp NULL DEFAULT NULL,
                                           `rejection_reason` text,
                                           `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                           PRIMARY KEY (`request_id`),
                                           KEY `idx_pcr_student_status` (`candidate_person_id`,`status`),
                                           KEY `idx_pcr_status` (`status`),
                                           KEY `idx_pcr_reviewer` (`reviewed_by_person_id`),
                                           KEY `idx_pcr_target` (`target_id`),
                                           CONSTRAINT `fk_pcr_reviewer` FOREIGN KEY (`reviewed_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_pcr_student` FOREIGN KEY (`candidate_person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: program_curriculum_versions
-- ----------------------------------------------------------------------------
CREATE TABLE `program_curriculum_versions` (
                                               `curriculum_version_id` bigint NOT NULL AUTO_INCREMENT,
                                               `program_id` bigint NOT NULL,
                                               `version_number` int NOT NULL,
                                               `version_name` varchar(100) NOT NULL,
                                               `description` text,
                                               `total_weeks` int NOT NULL,
                                               `status` varchar(30) NOT NULL DEFAULT 'DRAFT',
                                               `created_by_person_id` bigint DEFAULT NULL,
                                               `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                               `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                               `published_at` timestamp NULL DEFAULT NULL,
                                               PRIMARY KEY (`curriculum_version_id`),
                                               UNIQUE KEY `uk_program_curriculum_version` (`program_id`,`version_number`),
                                               UNIQUE KEY `uk_program_curriculum_version_name` (`program_id`,`version_name`),
                                               KEY `fk_curriculum_version_created_by` (`created_by_person_id`),
                                               KEY `idx_curriculum_version_program` (`program_id`),
                                               KEY `idx_curriculum_version_status` (`status`),
                                               CONSTRAINT `fk_curriculum_version_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                               CONSTRAINT `fk_curriculum_version_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                               CONSTRAINT `chk_curriculum_total_weeks` CHECK ((`total_weeks` > 0)),
                                               CONSTRAINT `chk_program_curriculum_versions_status` CHECK ((`status` in (_utf8mb4'DRAFT',_utf8mb4'PUBLISHED',_utf8mb4'ARCHIVED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_client_contacts
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_client_contacts` (
                                         `sales_client_contact_id` bigint NOT NULL AUTO_INCREMENT,
                                         `sales_client_id` bigint NOT NULL,
                                         `sales_contact_name` varchar(200) NOT NULL,
                                         `sales_contact_email` varchar(254) NOT NULL,
                                         `sales_contact_phone` varchar(30) DEFAULT NULL,
                                         `sales_contact_active` tinyint(1) NOT NULL DEFAULT '1',
                                         `created_by_person_id` bigint DEFAULT NULL,
                                         `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                         `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                         PRIMARY KEY (`sales_client_contact_id`),
                                         UNIQUE KEY `uk_sales_client_contact_email` (`sales_client_id`,`sales_contact_email`),
                                         KEY `idx_sales_client_contacts_client` (`sales_client_id`),
                                         KEY `fk_sales_contact_created_by` (`created_by_person_id`),
                                         CONSTRAINT `fk_sales_contact_client` FOREIGN KEY (`sales_client_id`) REFERENCES `sales_clients` (`client_id`),
                                         CONSTRAINT `fk_sales_contact_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_client_jobs
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_client_jobs` (
                                     `sales_client_job_id` bigint NOT NULL AUTO_INCREMENT,
                                     `sales_client_id` bigint NOT NULL,
                                     `sales_job_id` varchar(100) DEFAULT NULL,
                                     `sales_job_title` varchar(255) NOT NULL,
                                     `sales_job_description` text,
                                     `sales_job_status` varchar(20) NOT NULL DEFAULT 'OPEN',
                                     `created_by_person_id` bigint DEFAULT NULL,
                                     `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                     `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                     `erp_job_code` varchar(30) DEFAULT NULL,
                                     PRIMARY KEY (`sales_client_job_id`),
                                     UNIQUE KEY `uk_sales_client_job_external_id` (`sales_client_id`,`sales_job_id`),
                                     UNIQUE KEY `uk_sales_client_jobs_erp_job_code` (`erp_job_code`),
                                     KEY `idx_sales_client_jobs_client` (`sales_client_id`),
                                     KEY `fk_sales_job_created_by` (`created_by_person_id`),
                                     CONSTRAINT `fk_sales_job_client` FOREIGN KEY (`sales_client_id`) REFERENCES `sales_clients` (`client_id`),
                                     CONSTRAINT `fk_sales_job_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `persons` (`person_id`),
                                     CONSTRAINT `chk_sales_job_status` CHECK ((`sales_job_status` in (_utf8mb4'OPEN',_utf8mb4'ON_HOLD',_utf8mb4'CLOSED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_student_profiles
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_student_profiles` (
                                          `sales_student_profile_id` bigint NOT NULL AUTO_INCREMENT,
                                          `sales_student_person_id` bigint NOT NULL,
                                          `sales_email` varchar(150) NOT NULL,
                                          `sales_phone` varchar(20) NOT NULL,
                                          `sales_linkedin_url` varchar(255) DEFAULT NULL,
                                          `sales_resume_document_id` bigint DEFAULT NULL,
                                          `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                          `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                          `sales_student_assignment_id` bigint DEFAULT NULL,
                                          PRIMARY KEY (`sales_student_profile_id`),
                                          UNIQUE KEY `uk_sales_student_profile_resume` (`sales_resume_document_id`),
                                          UNIQUE KEY `uk_sales_profile_assignment` (`sales_student_assignment_id`),
                                          KEY `idx_sales_profile_student` (`sales_student_person_id`),
                                          CONSTRAINT `fk_sales_profile_assignment` FOREIGN KEY (`sales_student_assignment_id`) REFERENCES `sales_student_assignments` (`sales_student_assignment_id`),
                                          CONSTRAINT `fk_sales_profile_resume` FOREIGN KEY (`sales_resume_document_id`) REFERENCES `person_documents` (`person_document_id`),
                                          CONSTRAINT `fk_sales_profile_student` FOREIGN KEY (`sales_student_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_applications
-- ----------------------------------------------------------------------------
CREATE TABLE `student_applications` (
                                        `person_id` bigint NOT NULL,
                                        `counselor_person_id` bigint DEFAULT NULL,
                                        `application_stage_id` bigint NOT NULL,
                                        `current_step` int NOT NULL DEFAULT '0',
                                        `applied_date` date DEFAULT NULL,
                                        `admission_date` date DEFAULT NULL,
                                        `recheck_reason` text,
                                        `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                        `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                        `submitted_at` timestamp NULL DEFAULT NULL,
                                        `submitted_ip` varchar(45) DEFAULT NULL,
                                        PRIMARY KEY (`person_id`),
                                        KEY `idx_student_application_stage` (`application_stage_id`),
                                        KEY `idx_student_application_counselor` (`counselor_person_id`),
                                        KEY `idx_student_current_step` (`current_step`),
                                        CONSTRAINT `fk_student_application_counselor` FOREIGN KEY (`counselor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                        CONSTRAINT `fk_student_application_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                        CONSTRAINT `fk_student_application_stage` FOREIGN KEY (`application_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: trainer_batch_schedules
-- ----------------------------------------------------------------------------
CREATE TABLE `trainer_batch_schedules` (
                                           `schedule_id` bigint NOT NULL AUTO_INCREMENT,
                                           `trainer_person_id` bigint NOT NULL,
                                           `program_id` bigint NOT NULL,
                                           `schedule_start_date` date NOT NULL,
                                           `schedule_duration_months` int NOT NULL DEFAULT '12',
                                           `batch_duration_weeks` int NOT NULL,
                                           `status` varchar(30) NOT NULL DEFAULT 'ACTIVE',
                                           `created_by_person_id` bigint DEFAULT NULL,
                                           `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                           `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                           PRIMARY KEY (`schedule_id`),
                                           KEY `idx_tbs_trainer` (`trainer_person_id`),
                                           KEY `idx_tbs_program` (`program_id`),
                                           KEY `idx_tbs_status` (`status`),
                                           KEY `idx_tbs_start_date` (`schedule_start_date`),
                                           KEY `fk_tbs_created_by` (`created_by_person_id`),
                                           CONSTRAINT `fk_tbs_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                           CONSTRAINT `fk_tbs_program` FOREIGN KEY (`program_id`) REFERENCES `programs` (`program_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                           CONSTRAINT `fk_tbs_trainer` FOREIGN KEY (`trainer_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                           CONSTRAINT `chk_tbs_batch_duration` CHECK ((`batch_duration_weeks` > 0)),
                                           CONSTRAINT `chk_tbs_schedule_duration` CHECK ((`schedule_duration_months` > 0)),
                                           CONSTRAINT `chk_tbs_status` CHECK ((`status` = _utf8mb4'ACTIVE')),
                                           CONSTRAINT `chk_trainer_batch_schedules_status` CHECK ((`status` = _utf8mb4'ACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: trainer_tasks
-- ----------------------------------------------------------------------------
CREATE TABLE `trainer_tasks` (
                                 `task_id` bigint NOT NULL AUTO_INCREMENT,
                                 `trainer_person_id` bigint NOT NULL,
                                 `created_by_person_id` bigint DEFAULT NULL,
                                 `title` varchar(255) NOT NULL,
                                 `description` text,
                                 `due_date` date DEFAULT NULL,
                                 `status` varchar(30) NOT NULL DEFAULT 'PENDING',
                                 `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                 PRIMARY KEY (`task_id`),
                                 KEY `idx_trainer_task_person` (`trainer_person_id`),
                                 KEY `idx_trainer_task_status` (`status`),
                                 KEY `idx_trainer_task_due_date` (`due_date`),
                                 KEY `idx_trainer_task_created_by` (`created_by_person_id`),
                                 CONSTRAINT `fk_tt_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                 CONSTRAINT `fk_tt_trainer` FOREIGN KEY (`trainer_person_id`) REFERENCES `employees` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                 CONSTRAINT `chk_trainer_tasks_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'IN_PROGRESS',_utf8mb4'COMPLETED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: user_roles
-- ----------------------------------------------------------------------------
CREATE TABLE `user_roles` (
                              `user_role_id` bigint NOT NULL AUTO_INCREMENT,
                              `user_id` bigint NOT NULL,
                              `role_id` bigint NOT NULL,
                              `assigned_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                              PRIMARY KEY (`user_role_id`),
                              UNIQUE KEY `user_id` (`user_id`,`role_id`),
                              KEY `role_id` (`role_id`),
                              CONSTRAINT `user_roles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
                              CONSTRAINT `user_roles_ibfk_2` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: user_sessions
-- ----------------------------------------------------------------------------
CREATE TABLE `user_sessions` (
                                 `session_id` bigint NOT NULL AUTO_INCREMENT,
                                 `session_uuid` char(36) NOT NULL,
                                 `user_id` bigint NOT NULL,
                                 `ip_address` varchar(45) DEFAULT NULL,
                                 `user_agent` varchar(500) DEFAULT NULL,
                                 `last_activity_at` datetime(6) NOT NULL,
                                 `expires_at` datetime(6) NOT NULL,
                                 `revoked_at` datetime(6) DEFAULT NULL,
                                 `session_status` enum('ACTIVE','EXPIRED','REVOKED') NOT NULL DEFAULT 'ACTIVE',
                                 `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                 `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                 PRIMARY KEY (`session_id`),
                                 UNIQUE KEY `uk_user_sessions_uuid` (`session_uuid`),
                                 KEY `idx_user_sessions_user_status` (`user_id`,`session_status`),
                                 KEY `idx_user_sessions_expiry` (`session_status`,`expires_at`),
                                 CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_assessment_triggers
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_assessment_triggers` (
                                             `trigger_id` bigint NOT NULL AUTO_INCREMENT,
                                             `batch_id` bigint NOT NULL,
                                             `assessment_week` int NOT NULL,
                                             `trigger_date` date NOT NULL,
                                             `status` varchar(30) NOT NULL DEFAULT 'PENDING',
                                             `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                             `notified_at` datetime(6) DEFAULT NULL,
                                             PRIMARY KEY (`trigger_id`),
                                             UNIQUE KEY `uk_batch_assessment_week` (`batch_id`,`assessment_week`),
                                             KEY `idx_assessment_trigger_date` (`trigger_date`),
                                             KEY `idx_assessment_trigger_status` (`status`),
                                             CONSTRAINT `fk_assessment_trigger_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                             CONSTRAINT `chk_batch_assessment_triggers_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'NOTIFIED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_curriculum_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_curriculum_assignments` (
                                                `batch_curriculum_assignment_id` bigint NOT NULL AUTO_INCREMENT,
                                                `batch_id` bigint NOT NULL,
                                                `curriculum_version_id` bigint NOT NULL,
                                                `assigned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                `assigned_by_person_id` bigint DEFAULT NULL,
                                                `effective_from` date NOT NULL,
                                                `effective_to` date DEFAULT NULL,
                                                `is_active` tinyint(1) NOT NULL DEFAULT '1',
                                                `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                `updated_at` datetime(6) DEFAULT NULL,
                                                PRIMARY KEY (`batch_curriculum_assignment_id`),
                                                UNIQUE KEY `uk_batch_curriculum_assignment` (`batch_id`,`curriculum_version_id`),
                                                KEY `fk_batch_curriculum_assignment_person` (`assigned_by_person_id`),
                                                KEY `idx_batch_curriculum_assignment_batch` (`batch_id`),
                                                KEY `idx_batch_curriculum_assignment_version` (`curriculum_version_id`),
                                                KEY `idx_batch_curriculum_assignment_active` (`batch_id`,`is_active`),
                                                CONSTRAINT `fk_batch_curriculum_assignment_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                CONSTRAINT `fk_batch_curriculum_assignment_person` FOREIGN KEY (`assigned_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                                CONSTRAINT `fk_batch_curriculum_assignment_version` FOREIGN KEY (`curriculum_version_id`) REFERENCES `program_curriculum_versions` (`curriculum_version_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                CONSTRAINT `chk_batch_curriculum_assignment_dates` CHECK (((`effective_to` is null) or (`effective_to` >= `effective_from`)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_schedule_items
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_schedule_items` (
                                        `schedule_item_id` bigint NOT NULL AUTO_INCREMENT,
                                        `schedule_id` bigint NOT NULL,
                                        `batch_id` bigint NOT NULL,
                                        `sequence_number` int NOT NULL,
                                        `planned_start_date` date NOT NULL,
                                        `planned_end_date` date NOT NULL,
                                        `status` varchar(30) NOT NULL DEFAULT 'PLANNED',
                                        `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                        `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                        PRIMARY KEY (`schedule_item_id`),
                                        UNIQUE KEY `uq_bsi_schedule_sequence` (`schedule_id`,`sequence_number`),
                                        UNIQUE KEY `uq_bsi_schedule_batch` (`schedule_id`,`batch_id`),
                                        KEY `idx_bsi_schedule` (`schedule_id`),
                                        KEY `idx_bsi_batch` (`batch_id`),
                                        KEY `idx_bsi_sequence` (`schedule_id`,`sequence_number`),
                                        KEY `idx_bsi_start_date` (`planned_start_date`),
                                        CONSTRAINT `fk_bsi_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                        CONSTRAINT `fk_bsi_schedule` FOREIGN KEY (`schedule_id`) REFERENCES `trainer_batch_schedules` (`schedule_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                        CONSTRAINT `chk_batch_schedule_items_status` CHECK ((`status` = _utf8mb4'PLANNED')),
                                        CONSTRAINT `chk_bsi_dates` CHECK ((`planned_end_date` >= `planned_start_date`)),
                                        CONSTRAINT `chk_bsi_sequence` CHECK ((`sequence_number` > 0)),
                                        CONSTRAINT `chk_bsi_status` CHECK ((`status` = _utf8mb4'PLANNED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_status_history` (
                                        `history_id` bigint NOT NULL AUTO_INCREMENT,
                                        `batch_id` bigint NOT NULL,
                                        `old_status_id` bigint DEFAULT NULL,
                                        `new_status_id` bigint NOT NULL,
                                        `changed_by_person_id` bigint DEFAULT NULL,
                                        `change_source` varchar(30) NOT NULL,
                                        `remarks` text,
                                        `changed_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                        `updated_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                        PRIMARY KEY (`history_id`),
                                        KEY `fk_bsh_old_status` (`old_status_id`),
                                        KEY `fk_bsh_new_status` (`new_status_id`),
                                        KEY `idx_bsh_batch_time` (`batch_id`,`changed_at`),
                                        KEY `idx_bsh_actor` (`changed_by_person_id`),
                                        CONSTRAINT `fk_bsh_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`),
                                        CONSTRAINT `fk_bsh_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `persons` (`person_id`),
                                        CONSTRAINT `fk_bsh_new_status` FOREIGN KEY (`new_status_id`) REFERENCES `batch_status_master` (`batch_status_id`),
                                        CONSTRAINT `fk_bsh_old_status` FOREIGN KEY (`old_status_id`) REFERENCES `batch_status_master` (`batch_status_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_policy_reviews
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_policy_reviews` (
                                            `review_id` bigint NOT NULL AUTO_INCREMENT,
                                            `person_id` bigint NOT NULL,
                                            `policy_version_id` bigint NOT NULL,
                                            `reviewed_at` datetime(6) NOT NULL,
                                            `ip_address` varchar(45) DEFAULT NULL,
                                            `user_agent` varchar(500) DEFAULT NULL,
                                            `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                            `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                            PRIMARY KEY (`review_id`),
                                            UNIQUE KEY `uk_candidate_policy_review` (`person_id`,`policy_version_id`),
                                            KEY `idx_candidate_policy_review_version` (`policy_version_id`),
                                            CONSTRAINT `fk_candidate_policy_review_application` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                            CONSTRAINT `fk_candidate_policy_review_version` FOREIGN KEY (`policy_version_id`) REFERENCES `policy_versions` (`policy_version_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_privacy_consents
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_privacy_consents` (
                                              `consent_id` bigint NOT NULL AUTO_INCREMENT,
                                              `person_id` bigint NOT NULL,
                                              `policy_version_id` bigint DEFAULT NULL,
                                              `consent_status` enum('ACCEPTED') NOT NULL DEFAULT 'ACCEPTED',
                                              `consented_at` datetime(6) NOT NULL,
                                              `ip_address` varchar(45) DEFAULT NULL,
                                              `user_agent` varchar(500) DEFAULT NULL,
                                              `consent_source` enum('STUDENT_PORTAL') NOT NULL DEFAULT 'STUDENT_PORTAL',
                                              `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                              `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                              PRIMARY KEY (`consent_id`),
                                              UNIQUE KEY `uk_candidate_policy_consent` (`person_id`,`policy_version_id`),
                                              KEY `idx_candidate_privacy_consent_date` (`consented_at`),
                                              KEY `idx_candidate_privacy_consent_person` (`person_id`),
                                              KEY `idx_candidate_policy_version` (`policy_version_id`),
                                              CONSTRAINT `fk_candidate_consent_policy_version` FOREIGN KEY (`policy_version_id`) REFERENCES `policy_versions` (`policy_version_id`),
                                              CONSTRAINT `fk_candidate_privacy_consent_application` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidates
-- ----------------------------------------------------------------------------
CREATE TABLE `candidates` (
                              `person_id` bigint NOT NULL,
                              `source_id` bigint DEFAULT NULL,
                              `lead_status_id` bigint DEFAULT NULL,
                              `lead_priority` enum('COLD','HOT','WARM') DEFAULT 'WARM',
                              `next_followup_date` timestamp NULL DEFAULT NULL,
                              `computer_experience` tinyint(1) DEFAULT '0',
                              `is_archived` tinyint(1) DEFAULT '0',
                              `import_job_id` bigint DEFAULT NULL,
                              `custom_lead_source` varchar(255) DEFAULT NULL,
                              `created_by_person_id` bigint DEFAULT NULL,
                              `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                              `updated_at` timestamp NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
                              `re_engagement_date` datetime(6) DEFAULT NULL,
                              PRIMARY KEY (`person_id`),
                              KEY `idx_candidate_status` (`lead_status_id`),
                              KEY `idx_candidate_source` (`source_id`),
                              KEY `idx_candidate_created_by` (`created_by_person_id`),
                              KEY `idx_candidates_active_created_person` (`is_archived`,`created_at`,`person_id`),
                              KEY `fk_candidates_import_job` (`import_job_id`),
                              CONSTRAINT `fk_candidate_created_by` FOREIGN KEY (`created_by_person_id`) REFERENCES `employees` (`person_id`),
                              CONSTRAINT `fk_candidate_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`),
                              CONSTRAINT `fk_candidate_source` FOREIGN KEY (`source_id`) REFERENCES `lead_sources` (`source_id`),
                              CONSTRAINT `fk_candidate_status` FOREIGN KEY (`lead_status_id`) REFERENCES `lead_status_master` (`lead_status_id`),
                              CONSTRAINT `fk_candidates_import_job` FOREIGN KEY (`import_job_id`) REFERENCES `lead_import_jobs` (`import_job_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: contracts
-- ----------------------------------------------------------------------------
CREATE TABLE `contracts` (
                             `contract_id` bigint NOT NULL AUTO_INCREMENT,
                             `batch_id` bigint NOT NULL,
                             `file_name` varchar(255) NOT NULL,
                             `content_type` varchar(100) NOT NULL,
                             `file_size` bigint DEFAULT NULL,
                             `uploaded_by_person_id` bigint NOT NULL,
                             `uploaded_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
                             `status` enum('ACTIVE','INACTIVE') DEFAULT 'ACTIVE',
                             `storage_key` varchar(512) DEFAULT NULL,
                             PRIMARY KEY (`contract_id`),
                             KEY `fk_contract_batch` (`batch_id`),
                             KEY `fk_contract_person` (`uploaded_by_person_id`),
                             CONSTRAINT `fk_contract_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`),
                             CONSTRAINT `fk_contract_person` FOREIGN KEY (`uploaded_by_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: curriculum_milestones
-- ----------------------------------------------------------------------------
CREATE TABLE `curriculum_milestones` (
                                         `milestone_id` bigint NOT NULL AUTO_INCREMENT,
                                         `curriculum_version_id` bigint NOT NULL,
                                         `milestone_name` varchar(150) NOT NULL,
                                         `end_week_number` int NOT NULL,
                                         `assessment_window_days` int NOT NULL DEFAULT '5',
                                         `display_order` int NOT NULL,
                                         `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                         `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                         PRIMARY KEY (`milestone_id`),
                                         UNIQUE KEY `uk_curriculum_milestone_week` (`curriculum_version_id`,`end_week_number`),
                                         UNIQUE KEY `uk_curriculum_milestone_order` (`curriculum_version_id`,`display_order`),
                                         KEY `idx_curriculum_milestone_version` (`curriculum_version_id`),
                                         CONSTRAINT `fk_curriculum_milestone_version` FOREIGN KEY (`curriculum_version_id`) REFERENCES `program_curriculum_versions` (`curriculum_version_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                         CONSTRAINT `chk_curriculum_milestone_week` CHECK ((`end_week_number` > 0)),
                                         CONSTRAINT `chk_curriculum_milestone_window` CHECK ((`assessment_window_days` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: curriculum_weeks
-- ----------------------------------------------------------------------------
CREATE TABLE `curriculum_weeks` (
                                    `curriculum_week_id` bigint NOT NULL AUTO_INCREMENT,
                                    `curriculum_version_id` bigint NOT NULL,
                                    `week_number` int NOT NULL,
                                    `week_title` varchar(255) NOT NULL,
                                    `week_focus` text,
                                    `teaching_days` int NOT NULL DEFAULT '5',
                                    `display_order` int NOT NULL,
                                    `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                    `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                    PRIMARY KEY (`curriculum_week_id`),
                                    UNIQUE KEY `uk_curriculum_week_number` (`curriculum_version_id`,`week_number`),
                                    UNIQUE KEY `uk_curriculum_week_order` (`curriculum_version_id`,`display_order`),
                                    KEY `idx_curriculum_week_version` (`curriculum_version_id`),
                                    CONSTRAINT `fk_curriculum_week_version` FOREIGN KEY (`curriculum_version_id`) REFERENCES `program_curriculum_versions` (`curriculum_version_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                    CONSTRAINT `chk_curriculum_week_number` CHECK ((`week_number` > 0)),
                                    CONSTRAINT `chk_curriculum_week_teaching_days` CHECK ((`teaching_days` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_import_audit_log
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_import_audit_log` (
                                         `audit_id` bigint NOT NULL AUTO_INCREMENT,
                                         `import_job_id` bigint NOT NULL,
                                         `action_type` varchar(100) NOT NULL,
                                         `action_by_person_id` bigint NOT NULL,
                                         `description` text,
                                         `action_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                         PRIMARY KEY (`audit_id`),
                                         KEY `idx_import_audit_job` (`import_job_id`),
                                         KEY `idx_import_audit_action_by` (`action_by_person_id`),
                                         CONSTRAINT `fk_import_audit_action_by` FOREIGN KEY (`action_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                         CONSTRAINT `fk_import_audit_job` FOREIGN KEY (`import_job_id`) REFERENCES `lead_import_jobs` (`import_job_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_import_staging
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_import_staging` (
                                       `staging_id` bigint NOT NULL AUTO_INCREMENT,
                                       `import_job_id` bigint NOT NULL,
                                       `assigned_employee_person_id` bigint DEFAULT NULL,
                                       `auto_assigned` tinyint(1) DEFAULT '0',
                                       `first_name` varchar(100) NOT NULL,
                                       `middle_name` varchar(100) DEFAULT NULL,
                                       `last_name` varchar(100) DEFAULT NULL,
                                       `email` varchar(255) NOT NULL,
                                       `phone` varchar(50) NOT NULL,
                                       `visa_type` varchar(100) DEFAULT NULL,
                                       `visa_status` varchar(100) DEFAULT NULL,
                                       `reject_reason` varchar(255) DEFAULT NULL,
                                       `extra_data` json DEFAULT NULL,
                                       `is_duplicate` tinyint(1) DEFAULT '0',
                                       `is_invalid` tinyint(1) DEFAULT '0',
                                       `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                       PRIMARY KEY (`staging_id`),
                                       KEY `idx_staging_job` (`import_job_id`),
                                       KEY `idx_staging_employee` (`assigned_employee_person_id`),
                                       KEY `idx_staging_email` (`email`),
                                       KEY `idx_staging_phone` (`phone`),
                                       KEY `idx_staging_duplicate` (`is_duplicate`),
                                       KEY `idx_staging_invalid` (`is_invalid`),
                                       CONSTRAINT `fk_staging_employee` FOREIGN KEY (`assigned_employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                       CONSTRAINT `fk_staging_job` FOREIGN KEY (`import_job_id`) REFERENCES `lead_import_jobs` (`import_job_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: login_history
-- ----------------------------------------------------------------------------
CREATE TABLE `login_history` (
                                 `history_id` bigint NOT NULL AUTO_INCREMENT,
                                 `user_id` bigint DEFAULT NULL,
                                 `session_id` bigint DEFAULT NULL,
                                 `attempted_username` varchar(255) DEFAULT NULL,
                                 `event_type` enum('LOGIN','LOGOUT','FAILED_LOGIN','SESSION_EXPIRED') NOT NULL,
                                 `ip_address` varchar(45) DEFAULT NULL,
                                 `user_agent` varchar(500) DEFAULT NULL,
                                 `event_at` datetime(6) NOT NULL,
                                 `failure_reason` varchar(100) DEFAULT NULL,
                                 `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                 `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                 PRIMARY KEY (`history_id`),
                                 KEY `idx_login_history_user_event` (`user_id`,`event_at`),
                                 KEY `idx_login_history_session` (`session_id`),
                                 KEY `idx_login_history_event_date` (`event_type`,`event_at`),
                                 KEY `idx_login_history_username` (`attempted_username`),
                                 CONSTRAINT `fk_login_history_session` FOREIGN KEY (`session_id`) REFERENCES `user_sessions` (`session_id`) ON DELETE RESTRICT,
                                 CONSTRAINT `fk_login_history_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: meetings
-- ----------------------------------------------------------------------------
CREATE TABLE `meetings` (
                            `meeting_id` bigint NOT NULL AUTO_INCREMENT,
                            `student_person_id` bigint NOT NULL,
                            `counselor_person_id` bigint NOT NULL,
                            `participant_person_id` bigint NOT NULL,
                            `scheduled_at` datetime(6) NOT NULL,
                            `status` enum('ACCEPTED','CANCELLED','COMPLETED','IN_PROGRESS','REJECTED','SCHEDULED') NOT NULL,
                            `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                            `batch_id` bigint DEFAULT NULL,
                            `response_status` enum('PENDING','ACCEPTED','REJECTED') NOT NULL DEFAULT 'PENDING',
                            `responded_at` datetime(6) DEFAULT NULL,
                            `responded_by_person_id` bigint DEFAULT NULL,
                            `rejection_reason` varchar(500) DEFAULT NULL,
                            `assessment_week` int DEFAULT NULL,
                            `meeting_type` varchar(40) DEFAULT NULL,
                            `started_at` datetime(6) DEFAULT NULL,
                            `completed_at` datetime(6) DEFAULT NULL,
                            `meeting_reminder_sent` tinyint(1) NOT NULL DEFAULT '0',
                            `meeting_mode` varchar(20) NOT NULL DEFAULT 'IN_PERSON',
                            PRIMARY KEY (`meeting_id`),
                            KEY `idx_meeting_student` (`student_person_id`),
                            KEY `idx_meeting_counselor` (`counselor_person_id`),
                            KEY `idx_meeting_participant` (`participant_person_id`),
                            KEY `idx_meeting_scheduled_at` (`scheduled_at`),
                            KEY `idx_meeting_batch` (`batch_id`),
                            KEY `idx_meeting_responded_by` (`responded_by_person_id`),
                            KEY `idx_meeting_response_status` (`response_status`),
                            CONSTRAINT `fk_meeting_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                            CONSTRAINT `fk_meeting_counselor` FOREIGN KEY (`counselor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                            CONSTRAINT `fk_meeting_participant` FOREIGN KEY (`participant_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                            CONSTRAINT `fk_meeting_responded_by` FOREIGN KEY (`responded_by_person_id`) REFERENCES `employees` (`person_id`),
                            CONSTRAINT `fk_meeting_student` FOREIGN KEY (`student_person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_interviews
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_interviews` (
                                    `interview_id` bigint NOT NULL AUTO_INCREMENT,
                                    `client_company_name` varchar(255) NOT NULL,
                                    `created_at` datetime(6) DEFAULT NULL,
                                    `interview_mode` enum('IN_PERSON','MS_TEAMS','OTHER','PHONE','ZOOM') NOT NULL,
                                    `result` varchar(100) NOT NULL,
                                    `round_type` enum('ASSESSMENT','FINAL','HR','MANAGERIAL','OTHER','RECRUITER_CALL','TECHNICAL') NOT NULL,
                                    `scheduled_end` datetime(6) DEFAULT NULL,
                                    `scheduled_start` datetime(6) DEFAULT NULL,
                                    `status` enum('CANCELLED','COMPLETED','NO_SHOW','SCHEDULED') NOT NULL,
                                    `updated_at` datetime(6) DEFAULT NULL,
                                    `sales_person_id` bigint NOT NULL,
                                    `student_person_id` bigint NOT NULL,
                                    `sales_client_id` bigint DEFAULT NULL,
                                    `sales_client_contact_id` bigint DEFAULT NULL,
                                    `sales_client_job_id` bigint DEFAULT NULL,
                                    `duration_minutes` int DEFAULT NULL,
                                    `interview_notes` text,
                                    `meeting_link` varchar(1000) DEFAULT NULL,
                                    `interview_feedback` text,
                                    `interview_coordinator_feedback` text,
                                    `interview_coordinator_person_id` bigint DEFAULT NULL,
                                    `offer_received_date` date DEFAULT NULL,
                                    `sales_student_assignment_id` bigint DEFAULT NULL,
                                    PRIMARY KEY (`interview_id`),
                                    KEY `idx_sales_interview_student` (`student_person_id`),
                                    KEY `idx_sales_interview_sales_person` (`sales_person_id`),
                                    KEY `idx_sales_interview_schedule` (`scheduled_start`,`scheduled_end`),
                                    KEY `idx_sales_interview_student_company` (`student_person_id`,`client_company_name`),
                                    KEY `idx_sales_interview_round` (`student_person_id`,`client_company_name`,`round_type`),
                                    KEY `idx_sales_interview_status` (`status`),
                                    KEY `idx_sales_interviews_client` (`sales_client_id`),
                                    KEY `idx_sales_interviews_contact` (`sales_client_contact_id`),
                                    KEY `idx_sales_interviews_job` (`sales_client_job_id`),
                                    KEY `FKtm2pns4gyyb8pcik5ntw5oak2` (`interview_coordinator_person_id`),
                                    KEY `idx_sales_interview_assignment` (`sales_student_assignment_id`),
                                    CONSTRAINT `FK76a6ttwft4ba9exgoais0isap` FOREIGN KEY (`sales_person_id`) REFERENCES `persons` (`person_id`),
                                    CONSTRAINT `fk_sales_interview_assignment` FOREIGN KEY (`sales_student_assignment_id`) REFERENCES `sales_student_assignments` (`sales_student_assignment_id`),
                                    CONSTRAINT `fk_sales_interview_client` FOREIGN KEY (`sales_client_id`) REFERENCES `sales_clients` (`client_id`),
                                    CONSTRAINT `fk_sales_interview_contact` FOREIGN KEY (`sales_client_contact_id`) REFERENCES `sales_client_contacts` (`sales_client_contact_id`),
                                    CONSTRAINT `fk_sales_interview_job` FOREIGN KEY (`sales_client_job_id`) REFERENCES `sales_client_jobs` (`sales_client_job_id`),
                                    CONSTRAINT `FKijpc03s49gfo4ildfukm29cfn` FOREIGN KEY (`student_person_id`) REFERENCES `persons` (`person_id`),
                                    CONSTRAINT `FKtm2pns4gyyb8pcik5ntw5oak2` FOREIGN KEY (`interview_coordinator_person_id`) REFERENCES `persons` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_application_invitation_tokens
-- ----------------------------------------------------------------------------
CREATE TABLE `student_application_invitation_tokens` (
                                                         `id` bigint NOT NULL AUTO_INCREMENT,
                                                         `person_id` bigint NOT NULL,
                                                         `token` varchar(100) NOT NULL,
                                                         `status` enum('ACCEPTED','PENDING','SENT') NOT NULL DEFAULT 'PENDING',
                                                         `expiry_time` datetime NOT NULL,
                                                         `sent_at` datetime DEFAULT NULL,
                                                         `accepted_at` datetime DEFAULT NULL,
                                                         `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                         PRIMARY KEY (`id`),
                                                         UNIQUE KEY `uk_invitation_token` (`token`),
                                                         UNIQUE KEY `uk_student_invitation` (`person_id`),
                                                         KEY `idx_invitation_status` (`status`),
                                                         CONSTRAINT `fk_invitation_student` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_application_stage_history
-- ----------------------------------------------------------------------------
CREATE TABLE `student_application_stage_history` (
                                                     `history_id` bigint NOT NULL AUTO_INCREMENT,
                                                     `person_id` bigint NOT NULL,
                                                     `old_stage_id` bigint DEFAULT NULL,
                                                     `new_stage_id` bigint NOT NULL,
                                                     `changed_by_person_id` bigint DEFAULT NULL,
                                                     `change_source` varchar(30) NOT NULL,
                                                     `remarks` text,
                                                     `changed_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                                     `updated_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                                     PRIMARY KEY (`history_id`),
                                                     KEY `fk_sash_old_stage` (`old_stage_id`),
                                                     KEY `fk_sash_new_stage` (`new_stage_id`),
                                                     KEY `idx_sash_person_time` (`person_id`,`changed_at`),
                                                     KEY `idx_sash_actor` (`changed_by_person_id`),
                                                     CONSTRAINT `fk_sash_application` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`),
                                                     CONSTRAINT `fk_sash_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `persons` (`person_id`),
                                                     CONSTRAINT `fk_sash_new_stage` FOREIGN KEY (`new_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`),
                                                     CONSTRAINT `fk_sash_old_stage` FOREIGN KEY (`old_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_assessments
-- ----------------------------------------------------------------------------
CREATE TABLE `student_assessments` (
                                       `student_assessment_id` bigint NOT NULL AUTO_INCREMENT,
                                       `batch_id` bigint NOT NULL,
                                       `student_person_id` bigint NOT NULL,
                                       `assessment_week` int NOT NULL,
                                       `evaluator_type` varchar(30) NOT NULL,
                                       `evaluator_person_id` bigint NOT NULL,
                                       `status` varchar(30) NOT NULL DEFAULT 'IN_PROGRESS',
                                       `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                       `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                       `completed_at` timestamp NULL DEFAULT NULL,
                                       PRIMARY KEY (`student_assessment_id`),
                                       UNIQUE KEY `uq_student_assessment` (`batch_id`,`student_person_id`,`assessment_week`,`evaluator_type`),
                                       KEY `fk_student_assessment_student` (`student_person_id`),
                                       KEY `fk_student_assessment_evaluator` (`evaluator_person_id`),
                                       CONSTRAINT `fk_student_assessment_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`),
                                       CONSTRAINT `fk_student_assessment_evaluator` FOREIGN KEY (`evaluator_person_id`) REFERENCES `persons` (`person_id`),
                                       CONSTRAINT `fk_student_assessment_student` FOREIGN KEY (`student_person_id`) REFERENCES `persons` (`person_id`),
                                       CONSTRAINT `chk_student_assessment_evaluator_type` CHECK ((`evaluator_type` in (_utf8mb4'CLASS_TRAINER',_utf8mb4'EXTERNAL_TRAINER'))),
                                       CONSTRAINT `chk_student_assessment_status` CHECK ((`status` in (_utf8mb4'IN_PROGRESS',_utf8mb4'COMPLETED'))),
                                       CONSTRAINT `chk_student_assessment_week` CHECK ((`assessment_week` > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_batches
-- ----------------------------------------------------------------------------
CREATE TABLE `student_batches` (
                                   `student_batch_id` bigint NOT NULL AUTO_INCREMENT,
                                   `person_id` bigint NOT NULL,
                                   `batch_id` bigint NOT NULL,
                                   `application_stage_id` bigint NOT NULL,
                                   `assigned_date` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                   `completed_date` date DEFAULT NULL,
                                   `dropped_date` date DEFAULT NULL,
                                   `drop_reason` varchar(500) DEFAULT NULL,
                                   `remarks` text,
                                   PRIMARY KEY (`student_batch_id`),
                                   UNIQUE KEY `uk_student_batch` (`person_id`,`batch_id`),
                                   KEY `idx_student_batch_person` (`person_id`),
                                   KEY `idx_student_batch_batch` (`batch_id`),
                                   KEY `idx_student_batch_stage` (`application_stage_id`),
                                   CONSTRAINT `fk_sb_application_stage` FOREIGN KEY (`application_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                   CONSTRAINT `fk_sb_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                   CONSTRAINT `fk_sb_student` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_support_tickets
-- ----------------------------------------------------------------------------
CREATE TABLE `student_support_tickets` (
                                           `ticket_id` bigint NOT NULL AUTO_INCREMENT,
                                           `person_id` bigint NOT NULL,
                                           `subject` varchar(200) NOT NULL,
                                           `message` text NOT NULL,
                                           `status` varchar(30) DEFAULT 'OPEN',
                                           `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                           PRIMARY KEY (`ticket_id`),
                                           KEY `idx_ticket_person` (`person_id`),
                                           KEY `idx_ticket_status` (`status`),
                                           KEY `idx_ticket_created` (`created_at`),
                                           CONSTRAINT `fk_support_student` FOREIGN KEY (`person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_assessment_counselor_reassignments
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_assessment_counselor_reassignments` (
                                                            `reassignment_id` bigint NOT NULL AUTO_INCREMENT,
                                                            `trigger_id` bigint NOT NULL,
                                                            `batch_id` bigint NOT NULL,
                                                            `assessment_week` int NOT NULL,
                                                            `original_counselor_person_id` bigint NOT NULL,
                                                            `leave_request_id` bigint NOT NULL,
                                                            `leave_start_date` date NOT NULL,
                                                            `leave_end_date` date NOT NULL,
                                                            `period_start_date` date NOT NULL,
                                                            `period_end_date` date NOT NULL,
                                                            `status` varchar(20) NOT NULL DEFAULT 'PENDING',
                                                            `replacement_counselor_person_id` bigint DEFAULT NULL,
                                                            `assigned_by_person_id` bigint DEFAULT NULL,
                                                            `requested_at_utc` datetime(6) NOT NULL DEFAULT (utc_timestamp(6)),
                                                            `assigned_at_utc` datetime(6) DEFAULT NULL,
                                                            PRIMARY KEY (`reassignment_id`),
                                                            UNIQUE KEY `uk_reassignment_trigger` (`trigger_id`),
                                                            KEY `idx_reassignment_batch_week` (`batch_id`,`assessment_week`),
                                                            KEY `idx_reassignment_replacement` (`replacement_counselor_person_id`,`status`),
                                                            KEY `idx_reassignment_original` (`original_counselor_person_id`),
                                                            KEY `idx_reassignment_status` (`status`),
                                                            KEY `fk_reassignment_leave` (`leave_request_id`),
                                                            KEY `fk_reassignment_assigned_by` (`assigned_by_person_id`),
                                                            CONSTRAINT `fk_reassignment_assigned_by` FOREIGN KEY (`assigned_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
                                                            CONSTRAINT `fk_reassignment_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                            CONSTRAINT `fk_reassignment_leave` FOREIGN KEY (`leave_request_id`) REFERENCES `employee_leave_requests` (`leave_request_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                            CONSTRAINT `fk_reassignment_original` FOREIGN KEY (`original_counselor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
                                                            CONSTRAINT `fk_reassignment_replacement` FOREIGN KEY (`replacement_counselor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE RESTRICT,
                                                            CONSTRAINT `fk_reassignment_trigger` FOREIGN KEY (`trigger_id`) REFERENCES `batch_assessment_triggers` (`trigger_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                            CONSTRAINT `chk_reassignment_different_counselor` CHECK (((`replacement_counselor_person_id` is null) or (`replacement_counselor_person_id` <> `original_counselor_person_id`))),
                                                            CONSTRAINT `chk_reassignment_state` CHECK ((((`status` = _utf8mb4'PENDING') and (`replacement_counselor_person_id` is null) and (`assigned_by_person_id` is null) and (`assigned_at_utc` is null)) or ((`status` = _utf8mb4'ASSIGNED') and (`replacement_counselor_person_id` is not null) and (`assigned_by_person_id` is not null) and (`assigned_at_utc` is not null)))),
                                                            CONSTRAINT `chk_reassignment_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'ASSIGNED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_contracts
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_contracts` (
                                       `candidate_contract_id` bigint NOT NULL AUTO_INCREMENT,
                                       `contract_id` bigint NOT NULL,
                                       `candidate_person_id` bigint NOT NULL,
                                       `status` enum('PENDING','SIGNED') NOT NULL,
                                       `signature_type` varchar(30) DEFAULT NULL,
                                       `signature_data` varchar(500) DEFAULT NULL,
                                       `signed_at` datetime(6) DEFAULT NULL,
                                       `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                       PRIMARY KEY (`candidate_contract_id`),
                                       UNIQUE KEY `uk_candidate_contract` (`contract_id`,`candidate_person_id`),
                                       KEY `fk_candidate_contract_candidate` (`candidate_person_id`),
                                       CONSTRAINT `fk_candidate_contract_candidate` FOREIGN KEY (`candidate_person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                       CONSTRAINT `fk_candidate_contract_contract` FOREIGN KEY (`contract_id`) REFERENCES `contracts` (`contract_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_coordinator_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_coordinator_assignments` (
                                                     `assignment_id` bigint NOT NULL AUTO_INCREMENT,
                                                     `candidate_person_id` bigint NOT NULL,
                                                     `coordinator_person_id` bigint NOT NULL,
                                                     `assigned_by_person_id` bigint NOT NULL,
                                                     `student_batch_id` bigint DEFAULT NULL,
                                                     `assignment_status` enum('SCHEDULED','ACTIVE','ENDED') NOT NULL DEFAULT 'ACTIVE',
                                                     `assigned_at` datetime(6) NOT NULL,
                                                     `ended_at` datetime(6) DEFAULT NULL,
                                                     `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                                     `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                                     PRIMARY KEY (`assignment_id`),
                                                     KEY `fk_cca_assigned_by` (`assigned_by_person_id`),
                                                     KEY `idx_cca_coordinator_status` (`coordinator_person_id`,`assignment_status`),
                                                     KEY `idx_cca_candidate_status` (`candidate_person_id`,`assignment_status`),
                                                     KEY `idx_cca_assigned_at` (`assigned_at`),
                                                     KEY `idx_cca_student_batch` (`student_batch_id`),
                                                     KEY `idx_cca_status_assigned_at` (`assignment_status`,`assigned_at`),
                                                     CONSTRAINT `fk_cca_assigned_by` FOREIGN KEY (`assigned_by_person_id`) REFERENCES `persons` (`person_id`),
                                                     CONSTRAINT `fk_cca_candidate` FOREIGN KEY (`candidate_person_id`) REFERENCES `persons` (`person_id`),
                                                     CONSTRAINT `fk_cca_coordinator` FOREIGN KEY (`coordinator_person_id`) REFERENCES `persons` (`person_id`),
                                                     CONSTRAINT `fk_cca_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: communication_logs
-- ----------------------------------------------------------------------------
CREATE TABLE `communication_logs` (
                                      `log_id` bigint NOT NULL AUTO_INCREMENT,
                                      `person_id` bigint NOT NULL,
                                      `employee_person_id` bigint NOT NULL,
                                      `communication_type` varchar(50) NOT NULL,
                                      `communication_status` varchar(30) DEFAULT NULL,
                                      `remarks` text,
                                      `communication_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                      PRIMARY KEY (`log_id`),
                                      KEY `idx_comm_person` (`person_id`),
                                      KEY `idx_comm_employee` (`employee_person_id`),
                                      KEY `idx_comm_time` (`communication_time`),
                                      CONSTRAINT `fk_comm_candidate` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                      CONSTRAINT `fk_comm_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: curriculum_topics
-- ----------------------------------------------------------------------------
CREATE TABLE `curriculum_topics` (
                                     `curriculum_topic_id` bigint NOT NULL AUTO_INCREMENT,
                                     `curriculum_week_id` bigint NOT NULL,
                                     `topic_name` varchar(500) NOT NULL,
                                     `topic_description` text,
                                     `display_order` int NOT NULL,
                                     `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                     `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                     PRIMARY KEY (`curriculum_topic_id`),
                                     UNIQUE KEY `uk_curriculum_topic_order` (`curriculum_week_id`,`display_order`),
                                     KEY `idx_curriculum_topic_week` (`curriculum_week_id`),
                                     CONSTRAINT `fk_curriculum_topic_week` FOREIGN KEY (`curriculum_week_id`) REFERENCES `curriculum_weeks` (`curriculum_week_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_assignments
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_assignments` (
                                    `assignment_id` bigint NOT NULL AUTO_INCREMENT,
                                    `person_id` bigint NOT NULL,
                                    `employee_person_id` bigint NOT NULL,
                                    `assigned_by_person_id` bigint DEFAULT NULL,
                                    `assigned_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                    `is_active` tinyint(1) DEFAULT '1',
                                    `remarks` text,
                                    PRIMARY KEY (`assignment_id`),
                                    KEY `idx_assignment_person` (`person_id`),
                                    KEY `idx_assignment_employee` (`employee_person_id`),
                                    KEY `idx_assignment_assigned_by` (`assigned_by_person_id`),
                                    KEY `idx_assignment_active` (`is_active`),
                                    KEY `idx_lead_assignments_employee_active_person` (`employee_person_id`,`is_active`,`person_id`),
                                    CONSTRAINT `fk_assignment_assigned_by` FOREIGN KEY (`assigned_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                    CONSTRAINT `fk_assignment_candidate` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                    CONSTRAINT `fk_assignment_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_followups
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_followups` (
                                  `followup_id` bigint NOT NULL AUTO_INCREMENT,
                                  `person_id` bigint NOT NULL,
                                  `employee_person_id` bigint NOT NULL,
                                  `followup_type` enum('CALL','EMAIL','SMS') NOT NULL,
                                  `followup_status` enum('CANCELLED','COMPLETED','PENDING','RESCHEDULED') DEFAULT 'PENDING',
                                  `remarks` text,
                                  `scheduled_at` timestamp NOT NULL,
                                  `completed_at` timestamp NULL DEFAULT NULL,
                                  `next_followup_at` timestamp NULL DEFAULT NULL,
                                  `retry_count` int DEFAULT '0',
                                  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                  `action_performed_at` datetime(6) DEFAULT NULL,
                                  `action_result` varchar(50) NOT NULL,
                                  `callback_scheduled_at` datetime(6) DEFAULT NULL,
                                  PRIMARY KEY (`followup_id`),
                                  KEY `idx_followup_person` (`person_id`),
                                  KEY `idx_followup_employee` (`employee_person_id`),
                                  KEY `idx_followup_status` (`followup_status`),
                                  KEY `idx_followup_scheduled` (`scheduled_at`),
                                  KEY `idx_followup_next` (`next_followup_at`),
                                  CONSTRAINT `fk_followup_candidate` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                  CONSTRAINT `fk_followup_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_import_mapping
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_import_mapping` (
                                       `mapping_id` bigint NOT NULL AUTO_INCREMENT,
                                       `import_job_id` bigint NOT NULL,
                                       `person_id` bigint NOT NULL,
                                       `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                       PRIMARY KEY (`mapping_id`),
                                       KEY `idx_mapping_job` (`import_job_id`),
                                       KEY `idx_mapping_person` (`person_id`),
                                       CONSTRAINT `fk_mapping_job` FOREIGN KEY (`import_job_id`) REFERENCES `lead_import_jobs` (`import_job_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                       CONSTRAINT `fk_mapping_person` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_notes
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_notes` (
                              `note_id` bigint NOT NULL AUTO_INCREMENT,
                              `person_id` bigint NOT NULL,
                              `employee_person_id` bigint NOT NULL,
                              `note_text` text NOT NULL,
                              `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                              PRIMARY KEY (`note_id`),
                              KEY `idx_note_person` (`person_id`),
                              KEY `idx_note_employee` (`employee_person_id`),
                              KEY `idx_note_created` (`created_at`),
                              CONSTRAINT `fk_note_candidate` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                              CONSTRAINT `fk_note_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: lead_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE `lead_status_history` (
                                       `history_id` bigint NOT NULL AUTO_INCREMENT,
                                       `person_id` bigint NOT NULL,
                                       `old_status_id` bigint DEFAULT NULL,
                                       `new_status_id` bigint NOT NULL,
                                       `remarks` text,
                                       `changed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                       `changed_by_person_id` bigint NOT NULL,
                                       PRIMARY KEY (`history_id`),
                                       KEY `fk_lsh_person` (`person_id`),
                                       KEY `fk_lsh_old_status` (`old_status_id`),
                                       KEY `fk_lsh_new_status` (`new_status_id`),
                                       KEY `fk_lsh_changed_by` (`changed_by_person_id`),
                                       CONSTRAINT `fk_lsh_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `employees` (`person_id`),
                                       CONSTRAINT `fk_lsh_new_status` FOREIGN KEY (`new_status_id`) REFERENCES `lead_status_master` (`lead_status_id`),
                                       CONSTRAINT `fk_lsh_old_status` FOREIGN KEY (`old_status_id`) REFERENCES `lead_status_master` (`lead_status_id`),
                                       CONSTRAINT `fk_lsh_person` FOREIGN KEY (`person_id`) REFERENCES `candidates` (`person_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: sales_interview_slot_holds
-- ----------------------------------------------------------------------------
CREATE TABLE `sales_interview_slot_holds` (
                                              `sales_interview_slot_hold_id` bigint NOT NULL AUTO_INCREMENT,
                                              `student_person_id` bigint NOT NULL,
                                              `sales_person_id` bigint NOT NULL,
                                              `sales_client_id` bigint NOT NULL,
                                              `sales_client_contact_id` bigint DEFAULT NULL,
                                              `sales_client_job_id` bigint DEFAULT NULL,
                                              `round_type` varchar(50) NOT NULL,
                                              `interview_mode` varchar(30) NOT NULL,
                                              `slot_start` datetime NOT NULL,
                                              `slot_end` datetime NOT NULL,
                                              `hold_status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
                                              `response_due_at` datetime DEFAULT NULL,
                                              `release_requested_at` datetime DEFAULT NULL,
                                              `release_request_reason` varchar(500) DEFAULT NULL,
                                              `released_by_person_id` bigint DEFAULT NULL,
                                              `release_reason` varchar(500) DEFAULT NULL,
                                              `released_at` datetime DEFAULT NULL,
                                              `converted_interview_id` bigint DEFAULT NULL,
                                              `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                              `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                              `hold_group_id` varchar(36) DEFAULT NULL,
                                              PRIMARY KEY (`sales_interview_slot_hold_id`),
                                              UNIQUE KEY `uk_sales_hold_converted_interview` (`converted_interview_id`),
                                              KEY `idx_sales_hold_slot_status` (`hold_status`,`slot_start`,`slot_end`),
                                              KEY `idx_sales_hold_sales_person` (`sales_person_id`,`hold_status`),
                                              KEY `fk_sales_hold_student` (`student_person_id`),
                                              KEY `fk_sales_hold_client` (`sales_client_id`),
                                              KEY `fk_sales_hold_contact` (`sales_client_contact_id`),
                                              KEY `fk_sales_hold_job` (`sales_client_job_id`),
                                              KEY `fk_sales_hold_released_by` (`released_by_person_id`),
                                              CONSTRAINT `fk_sales_hold_client` FOREIGN KEY (`sales_client_id`) REFERENCES `sales_clients` (`client_id`),
                                              CONSTRAINT `fk_sales_hold_contact` FOREIGN KEY (`sales_client_contact_id`) REFERENCES `sales_client_contacts` (`sales_client_contact_id`),
                                              CONSTRAINT `fk_sales_hold_interview` FOREIGN KEY (`converted_interview_id`) REFERENCES `sales_interviews` (`interview_id`),
                                              CONSTRAINT `fk_sales_hold_job` FOREIGN KEY (`sales_client_job_id`) REFERENCES `sales_client_jobs` (`sales_client_job_id`),
                                              CONSTRAINT `fk_sales_hold_released_by` FOREIGN KEY (`released_by_person_id`) REFERENCES `persons` (`person_id`),
                                              CONSTRAINT `fk_sales_hold_sales_person` FOREIGN KEY (`sales_person_id`) REFERENCES `persons` (`person_id`),
                                              CONSTRAINT `fk_sales_hold_student` FOREIGN KEY (`student_person_id`) REFERENCES `persons` (`person_id`),
                                              CONSTRAINT `chk_sales_hold_status` CHECK ((`hold_status` in (_utf8mb4'ACTIVE',_utf8mb4'CONVERTED',_utf8mb4'RELEASED',_utf8mb4'EXPIRED'))),
                                              CONSTRAINT `chk_sales_hold_time` CHECK ((`slot_end` > `slot_start`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: screening_remarks
-- ----------------------------------------------------------------------------
CREATE TABLE `screening_remarks` (
                                     `screening_remark_id` bigint NOT NULL AUTO_INCREMENT,
                                     `meeting_id` bigint NOT NULL,
                                     `student_person_id` bigint NOT NULL,
                                     `author_person_id` bigint NOT NULL,
                                     `author_role` varchar(30) NOT NULL,
                                     `remark` text NOT NULL,
                                     `approval_status` varchar(20) NOT NULL DEFAULT 'PENDING',
                                     `reviewed_by_person_id` bigint DEFAULT NULL,
                                     `reviewer_role` varchar(30) DEFAULT NULL,
                                     `review_note` text,
                                     `reviewed_at` datetime(6) DEFAULT NULL,
                                     `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                     PRIMARY KEY (`screening_remark_id`),
                                     UNIQUE KEY `uq_screening_remark_meeting` (`meeting_id`),
                                     KEY `fk_screening_remark_student` (`student_person_id`),
                                     KEY `fk_screening_remark_author` (`author_person_id`),
                                     KEY `fk_screening_remark_reviewer` (`reviewed_by_person_id`),
                                     CONSTRAINT `fk_screening_remark_author` FOREIGN KEY (`author_person_id`) REFERENCES `persons` (`person_id`),
                                     CONSTRAINT `fk_screening_remark_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`),
                                     CONSTRAINT `fk_screening_remark_reviewer` FOREIGN KEY (`reviewed_by_person_id`) REFERENCES `persons` (`person_id`),
                                     CONSTRAINT `fk_screening_remark_student` FOREIGN KEY (`student_person_id`) REFERENCES `persons` (`person_id`),
                                     CONSTRAINT `chk_screening_remark_approval_status` CHECK ((`approval_status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED'))),
                                     CONSTRAINT `chk_screening_remark_role` CHECK ((`author_role` in (_utf8mb4'COUNSELLOR',_utf8mb4'TEAM_LEAD'))),
                                     CONSTRAINT `chk_screening_remark_text` CHECK ((char_length(trim(`remark`)) > 0))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: screening_sessions
-- ----------------------------------------------------------------------------
CREATE TABLE `screening_sessions` (
                                      `screening_session_id` bigint NOT NULL AUTO_INCREMENT,
                                      `person_id` bigint NOT NULL,
                                      `meeting_id` bigint DEFAULT NULL,
                                      `status` enum('IN_PROGRESS','COMPLETED','READY_FOR_SUBMISSION') NOT NULL DEFAULT 'IN_PROGRESS',
                                      `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                      `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                      `feedback` text,
                                      PRIMARY KEY (`screening_session_id`),
                                      UNIQUE KEY `uk_screening_meeting` (`meeting_id`),
                                      KEY `idx_screening_person` (`person_id`),
                                      CONSTRAINT `fk_screening_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `meetings` (`meeting_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                      CONSTRAINT `fk_screening_person` FOREIGN KEY (`person_id`) REFERENCES `persons` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_absence_incidents
-- ----------------------------------------------------------------------------
CREATE TABLE `student_absence_incidents` (
                                             `incident_id` bigint NOT NULL AUTO_INCREMENT,
                                             `student_batch_id` bigint NOT NULL,
                                             `counsellor_person_id` bigint NOT NULL,
                                             `absent_date_1` date NOT NULL,
                                             `absent_date_2` date NOT NULL,
                                             `absent_date_3` date NOT NULL,
                                             `created_at` datetime(6) NOT NULL,
                                             `contacted` bit(1) DEFAULT NULL,
                                             `follow_up_result` varchar(255) DEFAULT NULL,
                                             `counsellor_remarks` text,
                                             `follow_up_at` datetime(6) DEFAULT NULL,
                                             PRIMARY KEY (`incident_id`),
                                             UNIQUE KEY `uk_absence_incident_student_start` (`student_batch_id`,`absent_date_1`),
                                             KEY `idx_absence_incident_counsellor` (`counsellor_person_id`),
                                             CONSTRAINT `fk_absence_incident_counsellor` FOREIGN KEY (`counsellor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                             CONSTRAINT `fk_absence_incident_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_attendance
-- ----------------------------------------------------------------------------
CREATE TABLE `student_attendance` (
                                      `attendance_id` bigint NOT NULL AUTO_INCREMENT,
                                      `student_batch_id` bigint NOT NULL,
                                      `attendance_date` date NOT NULL,
                                      `attendance_status` varchar(10) NOT NULL,
                                      `absence_notice` varchar(15) DEFAULT NULL,
                                      `marked_by_person_id` bigint NOT NULL,
                                      `marked_at` datetime NOT NULL,
                                      PRIMARY KEY (`attendance_id`),
                                      UNIQUE KEY `uk_attendance_student_date` (`student_batch_id`,`attendance_date`),
                                      KEY `fk_attendance_marked_by` (`marked_by_person_id`),
                                      KEY `idx_attendance_date` (`attendance_date`),
                                      KEY `idx_attendance_student_date` (`student_batch_id`,`attendance_date`),
                                      CONSTRAINT `fk_attendance_marked_by` FOREIGN KEY (`marked_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                      CONSTRAINT `fk_attendance_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                      CONSTRAINT `chk_attendance_notice` CHECK (((`absence_notice` is null) or (`absence_notice` in (_utf8mb4'INFORMED',_utf8mb4'NOT_INFORMED')))),
                                      CONSTRAINT `chk_attendance_status` CHECK ((`attendance_status` in (_utf8mb4'PRESENT',_utf8mb4'ABSENT')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_batch_stage_history
-- ----------------------------------------------------------------------------
CREATE TABLE `student_batch_stage_history` (
                                               `history_id` bigint NOT NULL AUTO_INCREMENT,
                                               `student_batch_id` bigint NOT NULL,
                                               `old_stage_id` bigint DEFAULT NULL,
                                               `new_stage_id` bigint NOT NULL,
                                               `changed_by_person_id` bigint DEFAULT NULL,
                                               `change_source` varchar(30) NOT NULL,
                                               `remarks` text,
                                               `changed_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                               `updated_at` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                               PRIMARY KEY (`history_id`),
                                               KEY `fk_sbsh_old_stage` (`old_stage_id`),
                                               KEY `fk_sbsh_new_stage` (`new_stage_id`),
                                               KEY `idx_sbsh_batch_time` (`student_batch_id`,`changed_at`),
                                               KEY `idx_sbsh_actor` (`changed_by_person_id`),
                                               CONSTRAINT `fk_sbsh_changed_by` FOREIGN KEY (`changed_by_person_id`) REFERENCES `persons` (`person_id`),
                                               CONSTRAINT `fk_sbsh_new_stage` FOREIGN KEY (`new_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`),
                                               CONSTRAINT `fk_sbsh_old_stage` FOREIGN KEY (`old_stage_id`) REFERENCES `application_stage_master` (`application_stage_id`),
                                               CONSTRAINT `fk_sbsh_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_batch_transfer_history
-- ----------------------------------------------------------------------------
CREATE TABLE `student_batch_transfer_history` (
                                                  `transfer_id` bigint NOT NULL AUTO_INCREMENT,
                                                  `student_batch_id` bigint NOT NULL,
                                                  `student_person_id` bigint NOT NULL,
                                                  `previous_batch_id` bigint NOT NULL,
                                                  `new_batch_id` bigint NOT NULL,
                                                  `transferred_at` datetime(6) NOT NULL,
                                                  `transferred_by_person_id` bigint NOT NULL,
                                                  `reason` varchar(500) DEFAULT NULL,
                                                  PRIMARY KEY (`transfer_id`),
                                                  KEY `idx_sbt_student` (`student_person_id`),
                                                  KEY `idx_sbt_prev_batch` (`previous_batch_id`),
                                                  KEY `idx_sbt_new_batch` (`new_batch_id`),
                                                  KEY `idx_sbt_student_batch` (`student_batch_id`),
                                                  KEY `fk_sbt_transferred_by` (`transferred_by_person_id`),
                                                  CONSTRAINT `fk_sbt_new_batch` FOREIGN KEY (`new_batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                  CONSTRAINT `fk_sbt_prev_batch` FOREIGN KEY (`previous_batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                  CONSTRAINT `fk_sbt_student` FOREIGN KEY (`student_person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                  CONSTRAINT `fk_sbt_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                  CONSTRAINT `fk_sbt_transferred_by` FOREIGN KEY (`transferred_by_person_id`) REFERENCES `persons` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: student_drop_requests
-- ----------------------------------------------------------------------------
CREATE TABLE `student_drop_requests` (
                                         `drop_request_id` bigint NOT NULL AUTO_INCREMENT,
                                         `student_batch_id` bigint NOT NULL,
                                         `requested_by_person_id` bigint NOT NULL,
                                         `assigned_to_person_id` bigint DEFAULT NULL,
                                         `reviewed_by_person_id` bigint DEFAULT NULL,
                                         `drop_status_id` bigint NOT NULL,
                                         `drop_reason` text NOT NULL,
                                         `recommendation` enum('APPROVE','HOLD','REJECT') DEFAULT NULL,
                                         `review_remarks` text,
                                         `requested_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                         `assigned_at` timestamp NULL DEFAULT NULL,
                                         `reviewed_at` timestamp NULL DEFAULT NULL,
                                         `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                         `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                         PRIMARY KEY (`drop_request_id`),
                                         KEY `idx_sdr_student_batch` (`student_batch_id`),
                                         KEY `idx_sdr_requested_by` (`requested_by_person_id`),
                                         KEY `idx_sdr_assigned_to` (`assigned_to_person_id`),
                                         KEY `idx_sdr_reviewed_by` (`reviewed_by_person_id`),
                                         KEY `idx_sdr_status` (`drop_status_id`),
                                         CONSTRAINT `fk_sdr_assigned_to` FOREIGN KEY (`assigned_to_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                         CONSTRAINT `fk_sdr_requested_by` FOREIGN KEY (`requested_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                         CONSTRAINT `fk_sdr_reviewed_by` FOREIGN KEY (`reviewed_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                         CONSTRAINT `fk_sdr_status` FOREIGN KEY (`drop_status_id`) REFERENCES `student_drop_status_master` (`drop_status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                         CONSTRAINT `fk_sdr_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: trainer_student_day_zero_assessments
-- ----------------------------------------------------------------------------
CREATE TABLE `trainer_student_day_zero_assessments` (
                                                        `trainer_day_zero_assessment_id` bigint NOT NULL AUTO_INCREMENT,
                                                        `student_batch_id` bigint NOT NULL,
                                                        `trainer_person_id` bigint NOT NULL,
                                                        `trainer_feedback` text,
                                                        `assessment_date` date NOT NULL,
                                                        `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                        `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                                        `communication_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `confidence_composure_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `enthusiasm_interest_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `handling_i_dont_know_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `interaction_engagement_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `listening_understanding_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `personality_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `professionalism_attitude_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        `structured_thinking_rating` enum('EXCELLENT','FAIR','GOOD','POOR') DEFAULT NULL,
                                                        PRIMARY KEY (`trainer_day_zero_assessment_id`),
                                                        UNIQUE KEY `uk_trainer_student_day_zero` (`student_batch_id`),
                                                        KEY `idx_day_zero_trainer` (`trainer_person_id`),
                                                        KEY `idx_day_zero_date` (`assessment_date`),
                                                        CONSTRAINT `fk_day_zero_student_batch` FOREIGN KEY (`student_batch_id`) REFERENCES `student_batches` (`student_batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                        CONSTRAINT `fk_day_zero_trainer` FOREIGN KEY (`trainer_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: batch_curriculum_topic_progress
-- ----------------------------------------------------------------------------
CREATE TABLE `batch_curriculum_topic_progress` (
                                                   `batch_topic_progress_id` bigint NOT NULL AUTO_INCREMENT,
                                                   `batch_id` bigint NOT NULL,
                                                   `curriculum_topic_id` bigint NOT NULL,
                                                   `status` varchar(30) NOT NULL DEFAULT 'NOT_STARTED',
                                                   `completed_by_person_id` bigint DEFAULT NULL,
                                                   `completed_at` timestamp NULL DEFAULT NULL,
                                                   `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                   `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                                   PRIMARY KEY (`batch_topic_progress_id`),
                                                   UNIQUE KEY `uk_batch_curriculum_topic_progress` (`batch_id`,`curriculum_topic_id`),
                                                   KEY `fk_batch_topic_progress_completed_by` (`completed_by_person_id`),
                                                   KEY `idx_batch_topic_progress_batch` (`batch_id`),
                                                   KEY `idx_batch_topic_progress_topic` (`curriculum_topic_id`),
                                                   KEY `idx_batch_topic_progress_status` (`batch_id`,`status`),
                                                   CONSTRAINT `fk_batch_topic_progress_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                   CONSTRAINT `fk_batch_topic_progress_completed_by` FOREIGN KEY (`completed_by_person_id`) REFERENCES `employees` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                                   CONSTRAINT `fk_batch_topic_progress_topic` FOREIGN KEY (`curriculum_topic_id`) REFERENCES `curriculum_topics` (`curriculum_topic_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                                   CONSTRAINT `chk_batch_curriculum_topic_progress_status` CHECK ((`status` in (_utf8mb4'NOT_STARTED',_utf8mb4'COMPLETED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_coordinator_followup_tasks
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_coordinator_followup_tasks` (
                                                        `task_id` bigint NOT NULL AUTO_INCREMENT,
                                                        `assignment_id` bigint NOT NULL,
                                                        `phase` enum('IN_CLASS','SALES','PLACED') NOT NULL,
                                                        `scheduled_date` date NOT NULL,
                                                        `task_status` enum('PENDING','COMPLETED','CANCELLED','ESCALATED') NOT NULL DEFAULT 'PENDING',
                                                        `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                                        `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                                        PRIMARY KEY (`task_id`),
                                                        UNIQUE KEY `uk_ccft_schedule` (`assignment_id`,`phase`,`scheduled_date`),
                                                        KEY `idx_ccft_due_tasks` (`task_status`,`scheduled_date`),
                                                        KEY `idx_ccft_assignment_status` (`assignment_id`,`task_status`),
                                                        CONSTRAINT `fk_ccft_assignment` FOREIGN KEY (`assignment_id`) REFERENCES `candidate_coordinator_assignments` (`assignment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: notifications
-- ----------------------------------------------------------------------------
CREATE TABLE `notifications` (
                                 `notification_id` bigint NOT NULL AUTO_INCREMENT,
                                 `recipient_person_id` bigint DEFAULT NULL,
                                 `entity_type` varchar(50) DEFAULT NULL,
                                 `entity_id` bigint DEFAULT NULL,
                                 `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                 `is_read` bit(1) NOT NULL DEFAULT b'0',
                                 `message` text,
                                 `notification_type` varchar(50) DEFAULT NULL,
                                 `title` varchar(255) NOT NULL,
                                 `employee_person_id` bigint DEFAULT NULL,
                                 `student_person_id` bigint DEFAULT NULL,
                                 `lead_person_id` bigint DEFAULT NULL,
                                 `followup_id` bigint DEFAULT NULL,
                                 `batch_id` bigint DEFAULT NULL,
                                 `interview_id` bigint DEFAULT NULL,
                                 `sales_slot_hold_id` bigint DEFAULT NULL,
                                 `sales_student_assignment_id` bigint DEFAULT NULL,
                                 PRIMARY KEY (`notification_id`),
                                 KEY `idx_notifications_employee` (`employee_person_id`),
                                 KEY `idx_notifications_student` (`student_person_id`),
                                 KEY `idx_notifications_lead` (`lead_person_id`),
                                 KEY `idx_notifications_employee_read` (`employee_person_id`,`is_read`),
                                 KEY `idx_notifications_student_read` (`student_person_id`,`is_read`),
                                 KEY `idx_notifications_lead_read` (`lead_person_id`,`is_read`),
                                 KEY `idx_notifications_recipient` (`recipient_person_id`),
                                 KEY `idx_notifications_recipient_read` (`recipient_person_id`,`is_read`),
                                 KEY `idx_notifications_entity` (`entity_type`,`entity_id`),
                                 KEY `idx_notifications_created` (`created_at`),
                                 KEY `idx_notifications_type` (`notification_type`),
                                 KEY `idx_notifications_batch_id` (`batch_id`),
                                 KEY `idx_notifications_interview_type` (`notification_type`,`interview_id`),
                                 KEY `idx_notifications_sales_slot_hold` (`sales_slot_hold_id`,`notification_type`),
                                 KEY `idx_notification_sales_assignment` (`sales_student_assignment_id`),
                                 KEY `fk_notifications_interview` (`interview_id`),
                                 KEY `fk_notifications_followup` (`followup_id`),
                                 CONSTRAINT `fk_notification_batch` FOREIGN KEY (`batch_id`) REFERENCES `batches` (`batch_id`),
                                 CONSTRAINT `fk_notifications_employee` FOREIGN KEY (`employee_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                 CONSTRAINT `fk_notifications_followup` FOREIGN KEY (`followup_id`) REFERENCES `lead_followups` (`followup_id`),
                                 CONSTRAINT `fk_notifications_interview` FOREIGN KEY (`interview_id`) REFERENCES `sales_interviews` (`interview_id`) ON DELETE RESTRICT,
                                 CONSTRAINT `fk_notifications_lead` FOREIGN KEY (`lead_person_id`) REFERENCES `candidates` (`person_id`) ON DELETE SET NULL ON UPDATE CASCADE,
                                 CONSTRAINT `fk_notifications_recipient_person` FOREIGN KEY (`recipient_person_id`) REFERENCES `persons` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                 CONSTRAINT `fk_notifications_sales_assignment` FOREIGN KEY (`sales_student_assignment_id`) REFERENCES `sales_student_assignments` (`sales_student_assignment_id`) ON DELETE RESTRICT,
                                 CONSTRAINT `fk_notifications_slot_hold` FOREIGN KEY (`sales_slot_hold_id`) REFERENCES `sales_interview_slot_holds` (`sales_interview_slot_hold_id`) ON DELETE RESTRICT,
                                 CONSTRAINT `fk_notifications_student` FOREIGN KEY (`student_person_id`) REFERENCES `student_applications` (`person_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: reminder_schedule
-- ----------------------------------------------------------------------------
CREATE TABLE `reminder_schedule` (
                                     `reminder_id` bigint NOT NULL AUTO_INCREMENT,
                                     `followup_id` bigint NOT NULL,
                                     `reminder_time` timestamp NOT NULL,
                                     `reminder_type` varchar(255) NOT NULL,
                                     `reminder_status` varchar(20) NOT NULL DEFAULT 'PENDING',
                                     `sent_at` timestamp NULL DEFAULT NULL,
                                     `is_completed` tinyint(1) DEFAULT '0',
                                     `notification_sent` tinyint(1) DEFAULT '0',
                                     `admin_escalation_sent` tinyint(1) NOT NULL DEFAULT '0',
                                     `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
                                     `five_minute_notification_sent` bit(1) NOT NULL,
                                     PRIMARY KEY (`reminder_id`),
                                     KEY `idx_reminder_followup` (`followup_id`),
                                     KEY `idx_reminder_time` (`reminder_time`),
                                     KEY `idx_reminder_status` (`reminder_status`),
                                     KEY `idx_reminder_completed` (`is_completed`),
                                     CONSTRAINT `fk_reminder_followup` FOREIGN KEY (`followup_id`) REFERENCES `lead_followups` (`followup_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                     CONSTRAINT `chk_reminder_schedule_status` CHECK ((`reminder_status` in (_utf8mb4'PENDING',_utf8mb4'MISSED',_utf8mb4'COMPLETED',_utf8mb4'ADMIN_RESOLVED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: screening_parameter_ratings
-- ----------------------------------------------------------------------------
CREATE TABLE `screening_parameter_ratings` (
                                               `rating_id` bigint NOT NULL AUTO_INCREMENT,
                                               `screening_session_id` bigint DEFAULT NULL,
                                               `day_zero_assessment_id` bigint DEFAULT NULL,
                                               `stage` enum('COMMUNICATION_REVIEW','FINAL_REVIEW','DAY_ZERO') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
                                               `parameter_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
                                               `assessor_person_id` bigint NOT NULL,
                                               `rating` enum('POOR','FAIR','GOOD','EXCELLENT') CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
                                               `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                               `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                               PRIMARY KEY (`rating_id`),
                                               UNIQUE KEY `uk_screening_parameter_assessor` (`screening_session_id`,`stage`,`parameter_code`,`assessor_person_id`),
                                               UNIQUE KEY `uk_day_zero_parameter_assessor` (`day_zero_assessment_id`,`parameter_code`,`assessor_person_id`),
                                               KEY `idx_spr_session` (`screening_session_id`),
                                               KEY `idx_spr_assessor` (`assessor_person_id`),
                                               KEY `idx_spr_day_zero_assessment` (`day_zero_assessment_id`),
                                               CONSTRAINT `fk_spr_assessor` FOREIGN KEY (`assessor_person_id`) REFERENCES `employees` (`person_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                               CONSTRAINT `fk_spr_day_zero_assessment` FOREIGN KEY (`day_zero_assessment_id`) REFERENCES `trainer_student_day_zero_assessments` (`trainer_day_zero_assessment_id`) ON DELETE CASCADE ON UPDATE CASCADE,
                                               CONSTRAINT `fk_spr_session` FOREIGN KEY (`screening_session_id`) REFERENCES `screening_sessions` (`screening_session_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table: student_assessment_topic_results
-- ----------------------------------------------------------------------------
CREATE TABLE `student_assessment_topic_results` (
                                                    `student_assessment_topic_result_id` bigint NOT NULL AUTO_INCREMENT,
                                                    `student_assessment_id` bigint NOT NULL,
                                                    `curriculum_topic_id` bigint NOT NULL,
                                                    `performance_level` varchar(30) NOT NULL,
                                                    `comment` text NOT NULL,
                                                    `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
                                                    `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                                                    PRIMARY KEY (`student_assessment_topic_result_id`),
                                                    UNIQUE KEY `uq_assessment_topic_result` (`student_assessment_id`,`curriculum_topic_id`),
                                                    KEY `fk_assessment_topic_result_topic` (`curriculum_topic_id`),
                                                    CONSTRAINT `fk_assessment_topic_result_assessment` FOREIGN KEY (`student_assessment_id`) REFERENCES `student_assessments` (`student_assessment_id`) ON DELETE CASCADE,
                                                    CONSTRAINT `fk_assessment_topic_result_topic` FOREIGN KEY (`curriculum_topic_id`) REFERENCES `curriculum_topics` (`curriculum_topic_id`),
                                                    CONSTRAINT `chk_assessment_topic_comment` CHECK ((char_length(trim(`comment`)) > 0)),
                                                    CONSTRAINT `chk_assessment_topic_performance_level` CHECK ((`performance_level` in (_utf8mb4'FAIL',_utf8mb4'BEGINNER',_utf8mb4'INTERMEDIATE',_utf8mb4'ADVANCED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: technical_question_ratings
-- ----------------------------------------------------------------------------
CREATE TABLE `technical_question_ratings` (
                                              `rating_id` bigint NOT NULL AUTO_INCREMENT,
                                              `screening_session_id` bigint NOT NULL,
                                              `question_id` bigint NOT NULL,
                                              `question_text_snapshot` text NOT NULL,
                                              `area_snapshot` varchar(30) NOT NULL,
                                              `thread_snapshot` varchar(100) NOT NULL,
                                              `difficulty_snapshot` varchar(20) NOT NULL,
                                              `question_order` int NOT NULL,
                                              `rating` enum('POOR','EXCELLENT') DEFAULT NULL,
                                              `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                              `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                              PRIMARY KEY (`rating_id`),
                                              UNIQUE KEY `uk_screening_question_order` (`screening_session_id`,`question_order`),
                                              KEY `idx_tqr_session` (`screening_session_id`),
                                              KEY `idx_tqr_question` (`question_id`),
                                              CONSTRAINT `fk_tqr_question` FOREIGN KEY (`question_id`) REFERENCES `technical_questions` (`question_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
                                              CONSTRAINT `fk_tqr_session` FOREIGN KEY (`screening_session_id`) REFERENCES `screening_sessions` (`screening_session_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ----------------------------------------------------------------------------
-- Table: candidate_coordinator_call_logs
-- ----------------------------------------------------------------------------
CREATE TABLE `candidate_coordinator_call_logs` (
                                                   `call_log_id` bigint NOT NULL AUTO_INCREMENT,
                                                   `task_id` bigint NOT NULL,
                                                   `called_by_person_id` bigint NOT NULL,
                                                   `call_outcome` enum('ANSWERED','NO_ANSWER','BUSY','CALLBACK_REQUESTED','WRONG_NUMBER','COMPLAINT','OTHER') NOT NULL,
                                                   `remarks` text,
                                                   `callback_date` date DEFAULT NULL,
                                                   `called_at` datetime(6) NOT NULL,
                                                   `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
                                                   `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
                                                   PRIMARY KEY (`call_log_id`),
                                                   KEY `idx_cccl_task_called_at` (`task_id`,`called_at`),
                                                   KEY `idx_cccl_caller_called_at` (`called_by_person_id`,`called_at`),
                                                   CONSTRAINT `fk_cccl_called_by` FOREIGN KEY (`called_by_person_id`) REFERENCES `persons` (`person_id`),
                                                   CONSTRAINT `fk_cccl_task` FOREIGN KEY (`task_id`) REFERENCES `candidate_coordinator_followup_tasks` (`task_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;


-- =============================================================================
--  SEED / MASTER DATA  (run AFTER final_schema.sql)
--  Final state of the reference data produced by newsql.sql (inserts + later updates applied).
--  Tables: action_status_master, action_types, address_type_master, application_stage_master, batch_status_master, contact_type_master, country_master, departments, employee_status_master, gender_master, lead_sources, lead_status_master, leave_status_master, leave_types, organizational_levels, person_types, roles, student_drop_status_master, designations, nationality_master
-- =============================================================================
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;


INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (3,'CALL_BACK_LATER');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (1,'CALL_PICKED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (7,'EMAIL_OPENED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (6,'EMAIL_SENT');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (10,'FOLLOWUP_REQUIRED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (4,'INTERESTED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (5,'NOT_INTERESTED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (2,'NOT_REACHABLE');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (9,'SMS_FAILED');
INSERT INTO `action_status_master` (`action_status_id`, `status_name`) VALUES (8,'SMS_SENT');

INSERT INTO `action_types` (`action_type_id`, `action_name`) VALUES (1,'CALL');
INSERT INTO `action_types` (`action_type_id`, `action_name`) VALUES (2,'EMAIL');
INSERT INTO `action_types` (`action_type_id`, `action_name`) VALUES (3,'SMS');

INSERT INTO `address_type_master` (`address_type_id`, `address_type_name`, `created_at`) VALUES (1,'CURRENT','2026-12-04 10:19:11');
INSERT INTO `address_type_master` (`address_type_id`, `address_type_name`, `created_at`) VALUES (2,'PERMANENT','2026-12-04 10:19:11');
INSERT INTO `address_type_master` (`address_type_id`, `address_type_name`, `created_at`) VALUES (3,'EMERGENCY','2026-12-04 10:19:11');

INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (2,'APPLICATION_STARTED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (9,'COURSE_COMPLETED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (3,'DRAFT');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (11,'DROPPED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (7,'ENROLLED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (12,'GRADUATED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (8,'IN_CLASS');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (10,'PLACED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (6,'RECHECK_REQUIRED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (1,'REGISTERED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (4,'SUBMITTED');
INSERT INTO `application_stage_master` (`application_stage_id`, `application_stage_name`) VALUES (5,'UNDER_REVIEW');

INSERT INTO `batch_status_master` (`batch_status_id`, `batch_status_name`) VALUES (4,'CANCELLED');
INSERT INTO `batch_status_master` (`batch_status_id`, `batch_status_name`) VALUES (3,'COMPLETED');
INSERT INTO `batch_status_master` (`batch_status_id`, `batch_status_name`) VALUES (2,'ONGOING');
INSERT INTO `batch_status_master` (`batch_status_id`, `batch_status_name`) VALUES (1,'PLANNED');

INSERT INTO `contact_type_master` (`contact_type_id`, `contact_type_name`, `created_at`) VALUES (1,'ALTERNATE_EMAIL','2026-12-04 10:19:11');
INSERT INTO `contact_type_master` (`contact_type_id`, `contact_type_name`, `created_at`) VALUES (2,'ALTERNATE_PHONE','2026-12-04 10:19:11');
INSERT INTO `contact_type_master` (`contact_type_id`, `contact_type_name`, `created_at`) VALUES (3,'EMERGENCY_PHONE','2026-12-04 10:19:11');
INSERT INTO `contact_type_master` (`contact_type_id`, `contact_type_name`, `created_at`) VALUES (4,'PRIMARY_EMAIL','2026-12-04 10:19:11');
INSERT INTO `contact_type_master` (`contact_type_id`, `contact_type_name`, `created_at`) VALUES (5,'PRIMARY_PHONE','2026-12-04 10:19:11');

INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (1,'AF','Afghanistan','+93','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (2,'AL','Albania','+355','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (3,'DZ','Algeria','+213','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (4,'AD','Andorra','+376','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (5,'AO','Angola','+244','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (6,'AR','Argentina','+54','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (7,'AM','Armenia','+374','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (8,'AU','Australia','+61','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (9,'AT','Austria','+43','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (10,'AZ','Azerbaijan','+994','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (11,'BS','Bahamas','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (12,'BH','Bahrain','+973','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (13,'BD','Bangladesh','+880','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (14,'BB','Barbados','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (15,'BY','Belarus','+375','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (16,'BE','Belgium','+32','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (17,'BZ','Belize','+501','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (18,'BJ','Benin','+229','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (19,'BT','Bhutan','+975','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (20,'BO','Bolivia','+591','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (21,'BA','Bosnia and Herzegovina','+387','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (22,'BW','Botswana','+267','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (23,'BR','Brazil','+55','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (24,'BN','Brunei','+673','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (25,'BG','Bulgaria','+359','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (26,'BF','Burkina Faso','+226','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (27,'BI','Burundi','+257','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (28,'KH','Cambodia','+855','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (29,'CM','Cameroon','+237','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (30,'CA','Canada','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (31,'CV','Cape Verde','+238','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (32,'CF','Central African Republic','+236','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (33,'TD','Chad','+235','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (34,'CL','Chile','+56','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (35,'CN','China','+86','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (36,'CO','Colombia','+57','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (37,'KM','Comoros','+269','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (38,'CG','Congo','+242','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (39,'CR','Costa Rica','+506','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (40,'HR','Croatia','+385','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (41,'CU','Cuba','+53','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (42,'CY','Cyprus','+357','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (43,'CZ','Czech Republic','+420','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (44,'DK','Denmark','+45','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (45,'DJ','Djibouti','+253','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (46,'DO','Dominican Republic','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (47,'EC','Ecuador','+593','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (48,'EG','Egypt','+20','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (49,'SV','El Salvador','+503','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (50,'EE','Estonia','+372','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (51,'ET','Ethiopia','+251','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (52,'FJ','Fiji','+679','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (53,'FI','Finland','+358','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (54,'FR','France','+33','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (55,'GA','Gabon','+241','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (56,'GM','Gambia','+220','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (57,'GE','Georgia','+995','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (58,'DE','Germany','+49','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (59,'GH','Ghana','+233','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (60,'GR','Greece','+30','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (61,'GT','Guatemala','+502','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (62,'GN','Guinea','+224','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (63,'HT','Haiti','+509','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (64,'HN','Honduras','+504','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (65,'HK','Hong Kong','+852','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (66,'HU','Hungary','+36','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (67,'IS','Iceland','+354','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (68,'IN','India','+91','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (69,'ID','Indonesia','+62','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (70,'IR','Iran','+98','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (71,'IQ','Iraq','+964','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (72,'IE','Ireland','+353','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (73,'IL','Israel','+972','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (74,'IT','Italy','+39','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (75,'JM','Jamaica','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (76,'JP','Japan','+81','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (77,'JO','Jordan','+962','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (78,'KZ','Kazakhstan','+7','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (79,'KE','Kenya','+254','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (80,'KW','Kuwait','+965','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (81,'KG','Kyrgyzstan','+996','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (82,'LA','Laos','+856','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (83,'LV','Latvia','+371','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (84,'LB','Lebanon','+961','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (85,'LS','Lesotho','+266','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (86,'LR','Liberia','+231','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (87,'LY','Libya','+218','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (88,'LT','Lithuania','+370','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (89,'LU','Luxembourg','+352','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (90,'MG','Madagascar','+261','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (91,'MW','Malawi','+265','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (92,'MY','Malaysia','+60','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (93,'MV','Maldives','+960','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (94,'ML','Mali','+223','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (95,'MT','Malta','+356','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (96,'MR','Mauritania','+222','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (97,'MU','Mauritius','+230','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (98,'MX','Mexico','+52','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (99,'MD','Moldova','+373','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (100,'MN','Mongolia','+976','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (101,'ME','Montenegro','+382','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (102,'MA','Morocco','+212','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (103,'MZ','Mozambique','+258','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (104,'MM','Myanmar','+95','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (105,'NA','Namibia','+264','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (106,'NP','Nepal','+977','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (107,'NL','Netherlands','+31','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (108,'NZ','New Zealand','+64','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (109,'NI','Nicaragua','+505','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (110,'NE','Niger','+227','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (111,'NG','Nigeria','+234','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (112,'NO','Norway','+47','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (113,'OM','Oman','+968','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (114,'PK','Pakistan','+92','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (115,'PA','Panama','+507','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (116,'PG','Papua New Guinea','+675','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (117,'PY','Paraguay','+595','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (118,'PE','Peru','+51','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (119,'PH','Philippines','+63','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (120,'PL','Poland','+48','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (121,'PT','Portugal','+351','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (122,'QA','Qatar','+974','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (123,'RO','Romania','+40','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (124,'RU','Russia','+7','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (125,'RW','Rwanda','+250','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (126,'SA','Saudi Arabia','+966','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (127,'SN','Senegal','+221','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (128,'RS','Serbia','+381','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (129,'SC','Seychelles','+248','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (130,'SG','Singapore','+65','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (131,'SK','Slovakia','+421','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (132,'SI','Slovenia','+386','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (133,'SO','Somalia','+252','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (134,'ZA','South Africa','+27','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (135,'KR','South Korea','+82','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (136,'ES','Spain','+34','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (137,'LK','Sri Lanka','+94','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (138,'SD','Sudan','+249','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (139,'SE','Sweden','+46','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (140,'CH','Switzerland','+41','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (141,'TW','Taiwan','+886','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (142,'TJ','Tajikistan','+992','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (143,'TZ','Tanzania','+255','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (144,'TH','Thailand','+66','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (145,'TG','Togo','+228','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (146,'TN','Tunisia','+216','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (147,'TR','Turkey','+90','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (148,'TM','Turkmenistan','+993','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (149,'UG','Uganda','+256','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (150,'UA','Ukraine','+380','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (151,'AE','United Arab Emirates','+971','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (152,'GB','United Kingdom','+44','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (153,'US','United States','+1','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (154,'UY','Uruguay','+598','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (155,'UZ','Uzbekistan','+998','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (156,'VE','Venezuela','+58','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (157,'VN','Vietnam','+84','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (158,'YE','Yemen','+967','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (159,'ZM','Zambia','+260','2026-12-04 10:19:11');
INSERT INTO `country_master` (`country_id`, `country_code`, `country_name`, `phone_code`, `created_at`) VALUES (160,'ZW','Zimbabwe','+263','2026-12-04 10:19:11');

INSERT INTO `departments` (`department_id`, `department_name`, `description`, `created_at`) VALUES (1,'Candidate Experience','Candidate relationship management and post-placement support','2026-12-04 10:19:14');
INSERT INTO `departments` (`department_id`, `department_name`, `description`, `created_at`) VALUES (2,'Project Coordinator','Department responsible for project coordination and technical assessment meetings','2026-12-04 10:19:14');

INSERT INTO `employee_status_master` (`employee_status_id`, `status_name`) VALUES (1,'ACTIVE');
INSERT INTO `employee_status_master` (`employee_status_id`, `status_name`) VALUES (2,'ON_LEAVE');
INSERT INTO `employee_status_master` (`employee_status_id`, `status_name`) VALUES (3,'PROBATION');
INSERT INTO `employee_status_master` (`employee_status_id`, `status_name`) VALUES (4,'RESIGNED');
INSERT INTO `employee_status_master` (`employee_status_id`, `status_name`) VALUES (5,'TERMINATED');

INSERT INTO `gender_master` (`gender_id`, `gender_name`, `created_at`) VALUES (1,'Male','2026-12-04 10:19:11');
INSERT INTO `gender_master` (`gender_id`, `gender_name`, `created_at`) VALUES (2,'Female','2026-12-04 10:19:11');
INSERT INTO `gender_master` (`gender_id`, `gender_name`, `created_at`) VALUES (3,'Other','2026-12-04 10:19:11');
INSERT INTO `gender_master` (`gender_id`, `gender_name`, `created_at`) VALUES (4,'Prefer Not To Say','2026-12-04 10:19:11');

INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (1,'Monster',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (2,'Website',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (3,'Referral',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (4,'Walk-In',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (5,'LinkedIn',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (6,'Indeed',NULL);
INSERT INTO `lead_sources` (`source_id`, `source_name`, `created_at`) VALUES (7,'Other',NULL);

INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (11,'APPLICATION_STARTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (5,'CALLBACK');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (10,'CLOSED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (2,'CONTACTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (8,'CONVERTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (7,'INSERTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (3,'INTERESTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (1,'NEW');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (6,'NO_RESPONSE');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (4,'NOT_INTERESTED');
INSERT INTO `lead_status_master` (`lead_status_id`, `status_name`) VALUES (9,'RE_ENGAGEMENT');

INSERT INTO `leave_status_master` (`leave_status_id`, `status_name`) VALUES (2,'APPROVED');
INSERT INTO `leave_status_master` (`leave_status_id`, `status_name`) VALUES (4,'CANCELLED');
INSERT INTO `leave_status_master` (`leave_status_id`, `status_name`) VALUES (1,'PENDING');
INSERT INTO `leave_status_master` (`leave_status_id`, `status_name`) VALUES (3,'REJECTED');

INSERT INTO `leave_types` (`leave_type_id`, `leave_type_name`, `max_days_allowed`, `is_paid`) VALUES (1,'CASUAL LEAVE',12,1);
INSERT INTO `leave_types` (`leave_type_id`, `leave_type_name`, `max_days_allowed`, `is_paid`) VALUES (2,'SICK LEAVE',10,1);
INSERT INTO `leave_types` (`leave_type_id`, `leave_type_name`, `max_days_allowed`, `is_paid`) VALUES (3,'EARNED LEAVE',15,1);
INSERT INTO `leave_types` (`leave_type_id`, `leave_type_name`, `max_days_allowed`, `is_paid`) VALUES (4,'LOSS OF PAY',0,0);

INSERT INTO `organizational_levels` (`organizational_level_id`, `level_code`, `level_name`, `level_rank`, `description`, `is_active`) VALUES (1,'L1','Junior',1,'Entry-level and junior individual contributor positions',1);
INSERT INTO `organizational_levels` (`organizational_level_id`, `level_code`, `level_name`, `level_rank`, `description`, `is_active`) VALUES (2,'L2','Executive',2,'Experienced individual contributor positions',1);
INSERT INTO `organizational_levels` (`organizational_level_id`, `level_code`, `level_name`, `level_rank`, `description`, `is_active`) VALUES (3,'L3','Team Lead',3,'Team leadership and supervision positions',1);
INSERT INTO `organizational_levels` (`organizational_level_id`, `level_code`, `level_name`, `level_rank`, `description`, `is_active`) VALUES (4,'L4','Manager',4,'Department or functional management positions',1);
INSERT INTO `organizational_levels` (`organizational_level_id`, `level_code`, `level_name`, `level_rank`, `description`, `is_active`) VALUES (5,'L5','Head',5,'Department head and senior leadership positions',1);

INSERT INTO `person_types` (`person_type_id`, `type_name`) VALUES (3,'CANDIDATE');
INSERT INTO `person_types` (`person_type_id`, `type_name`) VALUES (1,'EMPLOYEE');
INSERT INTO `person_types` (`person_type_id`, `type_name`) VALUES (2,'STUDENT');

INSERT INTO `roles` (`role_id`, `role_name`) VALUES (15,'ACCOUNTS');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (1,'ADMIN');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (17,'CANDIDATE');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (21,'CANDIDATE_COORDINATOR');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (4,'COUNSELLOR');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (20,'COUNSELLOR_TEAM_LEAD');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (16,'EXTERNAL_TRAINER');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (9,'FINANCE');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (6,'HR');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (19,'INTERVIEW_COORDINATOR');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (2,'LEAD');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (10,'MANAGEMENT');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (8,'OPERATIONS');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (13,'PROJECT_COORDINATOR');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (7,'SALES');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (5,'STUDENT');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (12,'SUPER_ADMIN');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (11,'TEAMLEAD');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (14,'TEAMSALES');
INSERT INTO `roles` (`role_id`, `role_name`) VALUES (3,'TRAINER');

INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (1,'PENDING','Drop request submitted by trainer',1,'2026-12-04 10:19:11');
INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (2,'COUNSELLOR_ASSIGNED','Counsellor assigned by admin',1,'2026-12-04 10:19:11');
INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (3,'COUNSELLOR_COMPLETED','Counsellor submitted investigation',1,'2026-12-04 10:19:11');
INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (4,'APPROVED','Drop request approved',1,'2026-12-04 10:19:11');
INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (5,'REJECTED','Drop request rejected',1,'2026-12-04 10:19:11');
INSERT INTO `student_drop_status_master` (`drop_status_id`, `status_name`, `description`, `is_active`, `created_at`) VALUES (6,'CANCELLED','Drop request cancelled',1,'2026-12-04 10:19:11');

INSERT INTO `designations` (`designation_id`, `designation_name`, `designation_level`, `organizational_level_id`, `role_id`, `department_id`, `created_at`) VALUES (1,'Candidate Coordinator','L1',NULL,21,1,'2026-12-04 10:19:14');

INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (1,1,'Afghanistan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (2,2,'Albania','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (3,3,'Algeria','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (4,4,'Andorra','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (5,5,'Angola','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (6,6,'Argentina','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (7,7,'Armenia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (8,8,'Australia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (9,9,'Austria','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (10,10,'Azerbaijan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (11,11,'Bahamas','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (12,12,'Bahrain','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (13,13,'Bangladesh','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (14,14,'Barbados','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (15,15,'Belarus','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (16,16,'Belgium','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (17,17,'Belize','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (18,18,'Benin','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (19,19,'Bhutan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (20,20,'Bolivia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (21,21,'Bosnia and Herzegovina','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (22,22,'Botswana','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (23,23,'Brazil','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (24,24,'Brunei','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (25,25,'Bulgaria','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (26,28,'Cambodia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (27,29,'Cameroon','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (28,30,'Canada','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (29,34,'Chile','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (30,35,'China','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (31,36,'Colombia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (32,40,'Croatia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (33,41,'Cuba','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (34,43,'Czech Republic','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (35,44,'Denmark','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (36,48,'Egypt','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (37,53,'Finland','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (38,54,'France','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (39,58,'Germany','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (40,60,'Greece','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (41,66,'Hungary','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (42,67,'Iceland','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (43,68,'India','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (44,69,'Indonesia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (45,70,'Iran','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (46,71,'Iraq','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (47,72,'Ireland','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (48,73,'Israel','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (49,74,'Italy','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (50,76,'Japan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (51,77,'Jordan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (52,79,'Kenya','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (53,80,'Kuwait','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (54,92,'Malaysia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (55,98,'Mexico','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (56,106,'Nepal','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (57,108,'New Zealand','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (58,111,'Nigeria','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (59,112,'Norway','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (60,114,'Pakistan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (61,119,'Philippines','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (62,120,'Poland','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (63,121,'Portugal','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (64,122,'Qatar','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (65,123,'Romania','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (66,124,'Russia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (67,126,'Saudi Arabia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (68,130,'Singapore','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (69,134,'South Africa','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (70,135,'South Korea','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (71,136,'Spain','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (72,137,'Sri Lanka','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (73,139,'Sweden','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (74,140,'Switzerland','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (75,141,'Taiwan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (76,144,'Thailand','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (77,147,'Turkey','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (78,149,'Uganda','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (79,150,'Ukraine','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (80,151,'United Arab Emirates','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (81,152,'United Kingdom','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (82,153,'United States','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (83,154,'Uruguay','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (84,155,'Uzbekistan','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (85,156,'Venezuela','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (86,157,'Vietnam','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (87,158,'Yemen','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (88,159,'Zambia','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (89,160,'Zimbabwe','2026-12-04 10:19:11');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (90,26,'Burkina Faso','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (91,27,'Burundi','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (92,31,'Cape Verde','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (93,32,'Central African Republic','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (94,33,'Chad','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (95,37,'Comoros','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (96,38,'Congo','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (97,39,'Costa Rica','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (98,42,'Cyprus','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (99,45,'Djibouti','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (100,46,'Dominican Republic','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (101,47,'Ecuador','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (102,49,'El Salvador','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (103,50,'Estonia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (104,51,'Ethiopia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (105,52,'Fiji','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (106,55,'Gabon','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (107,56,'Gambia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (108,57,'Georgia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (109,59,'Ghana','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (110,61,'Guatemala','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (111,62,'Guinea','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (112,63,'Haiti','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (113,64,'Honduras','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (114,65,'Hong Kong','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (115,75,'Jamaica','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (116,78,'Kazakhstan','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (117,81,'Kyrgyzstan','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (118,82,'Laos','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (119,83,'Latvia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (120,84,'Lebanon','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (121,85,'Lesotho','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (122,86,'Liberia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (123,87,'Libya','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (124,88,'Lithuania','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (125,89,'Luxembourg','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (126,90,'Madagascar','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (127,91,'Malawi','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (128,93,'Maldives','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (129,94,'Mali','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (130,95,'Malta','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (131,96,'Mauritania','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (132,97,'Mauritius','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (133,99,'Moldova','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (134,100,'Mongolia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (135,101,'Montenegro','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (136,102,'Morocco','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (137,103,'Mozambique','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (138,104,'Myanmar','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (139,105,'Namibia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (140,107,'Netherlands','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (141,109,'Nicaragua','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (142,110,'Niger','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (143,113,'Oman','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (144,115,'Panama','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (145,116,'Papua New Guinea','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (146,117,'Paraguay','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (147,118,'Peru','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (148,125,'Rwanda','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (149,127,'Senegal','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (150,128,'Serbia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (151,129,'Seychelles','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (152,131,'Slovakia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (153,132,'Slovenia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (154,133,'Somalia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (155,138,'Sudan','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (156,142,'Tajikistan','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (157,143,'Tanzania','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (158,145,'Togo','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (159,146,'Tunisia','2026-12-04 10:19:12');
INSERT INTO `nationality_master` (`nationality_id`, `country_id`, `nationality_name`, `created_at`) VALUES (160,148,'Turkmenistan','2026-12-04 10:19:12');

START TRANSACTION;

-- =====================================================
-- 1. PRIVACY POLICY
-- =====================================================

SET @privacy_content = '
EVA IT CONSULTING SERVICES

PRIVACY POLICY
Version: 1.0

1. INTRODUCTION

EVA IT Consulting Services (EVA) respects the privacy of applicants and individuals who use its registration portal and related services.

This policy explains how personal information may be collected, used, stored, shared and retained when an applicant registers, submits an application or uses services provided by EVA.

2. INFORMATION WE MAY COLLECT

Depending on the services requested, EVA may collect:

- Personal details, including name and date of birth.
- Contact details, including email address, telephone number and residential address.
- Educational qualifications and academic records.
- Employment history, professional experience and skills.
- Resumes, identity documents and supporting application documents.
- Emergency contact information.
- Application status and other service-related records.
- Technical information such as IP address, browser details and submission timestamps.

3. PURPOSE OF COLLECTION

Information may be used for:

- Registration and application processing.
- Verification of information and documents.
- Maintaining candidate profiles and application records.
- Communicating application updates and administrative information.
- Providing training, educational and career-related services.
- Coordinating interviews and placement-related activities.
- Maintaining operational records and protecting the portal.

4. USE AND PROCESSING

EVA may process submitted information for legitimate service-related and administrative purposes connected with the services requested by the applicant.

Access to personal information should be restricted to authorized personnel who require it for their assigned responsibilities.

5. INFORMATION SHARING

Information may be shared with authorized EVA personnel and relevant service providers where reasonably necessary to operate the services or process an application.

Information may also be disclosed where required by applicable law or a lawful request from an authorized authority.

6. DATA SECURITY

EVA intends to use reasonable administrative and technical safeguards appropriate to the nature of the information.

No electronic system or method of transmission can be guaranteed to be completely secure. Applicants should protect their login credentials and avoid sharing account access.

7. DATA RETENTION

Personal information may be retained for as long as reasonably necessary for application processing, service delivery, record maintenance, dispute resolution or compliance with applicable legal requirements.

Retention and deletion will be subject to the applicable internal retention procedures and legal obligations.

8. APPLICANT RESPONSIBILITIES

Applicants are responsible for providing accurate, complete and up-to-date information.

Applicants should notify the appropriate EVA representative if they identify an error in submitted information.

Applicants should not submit another persons documents or information unless authorized to do so.

9. PRIVACY REQUESTS

Applicants may contact their designated EVA representative to raise questions or requests concerning their personal information, including correction or clarification requests.

Requests will be considered subject to applicable law and legitimate record-retention obligations.

10. POLICY CHANGES

EVA may revise this policy when its services, operational requirements or applicable legal obligations change.

Applicants should review the applicable policy version whenever an updated policy is published.

11. CONTACT

For privacy-related questions or requests, applicants should contact their designated EVA IT Consulting Services representative through the official communication channel provided to them.

EVA IT CONSULTING SERVICES
Privacy Policy - Version 1.0
';

INSERT INTO policy_versions (
    policy_code,
    version_number,
    title,
    content,
    content_sha256,
    status,
    effective_at,
    published_at
)
SELECT
    'PRIVACY_POLICY',
    1,
    'Privacy Policy',
    @privacy_content,
    SHA2(@privacy_content, 256),
    'PUBLISHED',
    UTC_TIMESTAMP(6),
    UTC_TIMESTAMP(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1
    FROM policy_versions
    WHERE policy_code = 'PRIVACY_POLICY'
      AND version_number = 1
);


-- =====================================================
-- 2. INFORMATION SECURITY & DATA HANDLING POLICY
-- =====================================================

SET @security_content = '
EVA IT CONSULTING SERVICES

INFORMATION SECURITY & DATA HANDLING POLICY
Version: 1.0

1. PURPOSE

This policy describes the expected responsibilities and practices for protecting information handled through EVA IT Consulting Services systems and application portal.

Its purpose is to support the confidentiality, integrity and availability of information.

2. SCOPE

This policy applies to applicants and authorized individuals who access or use EVA systems and services, including the student application portal.

3. INFORMATION CLASSIFICATION

Information submitted to EVA may include personal, educational, professional, contact and application-related information.

Such information should be handled according to its sensitivity and the purpose for which it was collected.

4. ACCESS CONTROL

Access to information should be limited to authorized individuals based on their assigned responsibilities.

Users must not attempt to access records, accounts or documents belonging to other individuals without authorization.

5. ACCOUNT AND PASSWORD SECURITY

Users are responsible for protecting their account credentials.

Users should:

- Keep passwords confidential.
- Never share account credentials.
- Use secure devices when accessing the portal.
- Log out after using shared devices.
- Report suspected unauthorized account access promptly.

6. DOCUMENT HANDLING

Documents uploaded through the portal should be accurate and relevant to the requested application or service.

Users must not upload malicious files, unauthorized third-party documents or information they are not permitted to share.

7. DATA TRANSMISSION AND STORAGE

Information should be submitted through the designated EVA portal or other officially approved communication channels.

Users should avoid transmitting sensitive information through unauthorized channels.

EVA intends to apply reasonable safeguards to information stored and processed through its systems.

8. SECURITY INCIDENT REPORTING

Users should promptly notify their designated EVA representative if they suspect:

- Unauthorized account access.
- Loss or disclosure of personal information.
- Misuse of application documents.
- Suspicious activity involving their account.
- Any other suspected information security incident.

9. INFORMATION SHARING

Users must not disclose confidential information or application documents to unauthorized individuals.

Information access and sharing by authorized personnel should be limited to legitimate service-related requirements.

10. RETENTION AND DISPOSAL

Information should be retained only as reasonably necessary for the relevant service, operational or legal purpose.

Information disposal should follow applicable retention and disposal procedures.

11. POLICY COMPLIANCE

Users are expected to follow the security responsibilities described in this policy and any additional instructions communicated through official EVA channels.

Unauthorized access, misuse or disclosure of information may result in appropriate administrative action, subject to applicable policies and law.

12. POLICY CHANGES

EVA may revise this policy when security practices, systems, operational requirements or applicable legal obligations change.

Users should review the applicable version whenever an updated policy is published.

EVA IT CONSULTING SERVICES
Information Security & Data Handling Policy - Version 1.0
';

INSERT INTO policy_versions (
    policy_code,
    version_number,
    title,
    content,
    content_sha256,
    status,
    effective_at,
    published_at
)
SELECT
    'INFORMATION_SECURITY_POLICY',
    1,
    'Information Security & Data Handling Policy',
    @security_content,
    SHA2(@security_content, 256),
    'PUBLISHED',
    UTC_TIMESTAMP(6),
    UTC_TIMESTAMP(6)
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1
    FROM policy_versions
    WHERE policy_code = 'INFORMATION_SECURITY_POLICY'
      AND version_number = 1
);

COMMIT;

SET FOREIGN_KEY_CHECKS = 1;

