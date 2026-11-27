-- ============================================================================
-- VVITU Library Member Management System — MySQL Database Schema
-- Institution: Vasireddy Venkatadri International Technological University
-- Reference: Project Report Section 4.3 (Database Design) & 4.4 (ER Diagram)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS vvitu_library_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE vvitu_library_db;

-- 1. Member Table (Section 4.3.1)
CREATE TABLE IF NOT EXISTS Member (
  Member_ID    VARCHAR(32)  NOT NULL,
  Member_Name  VARCHAR(120) NOT NULL,
  Department   VARCHAR(80)  NOT NULL,
  Email        VARCHAR(150) NOT NULL,
  Phone        VARCHAR(20)  NOT NULL,
  Member_Type  ENUM('Student', 'Faculty') NOT NULL DEFAULT 'Student',
  Created_At   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (Member_ID),
  UNIQUE KEY uq_member_email (Email),
  INDEX idx_member_name (Member_Name),
  INDEX idx_member_dept (Department)
) ENGINE=InnoDB;

-- 2. Membership Table (Section 4.3.2 — 1:M with Member)
CREATE TABLE IF NOT EXISTS Membership (
  Membership_ID VARCHAR(32) NOT NULL,
  Member_ID     VARCHAR(32) NOT NULL,
  Start_Date    DATE        NOT NULL,
  Expiry_Date   DATE        NOT NULL,
  Status        ENUM('Active', 'Expired') NOT NULL DEFAULT 'Active',
  PRIMARY KEY (Membership_ID),
  CONSTRAINT fk_membership_member
    FOREIGN KEY (Member_ID) REFERENCES Member (Member_ID)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_membership_member (Member_ID),
  INDEX idx_membership_status (Status),
  INDEX idx_membership_expiry (Expiry_Date)
) ENGINE=InnoDB;

-- 3. Fine_Payment Table (Section 4.3.3 — 1:M with Member)
CREATE TABLE IF NOT EXISTS Fine_Payment (
  Fine_ID        VARCHAR(32)    NOT NULL,
  Member_ID      VARCHAR(32)    NOT NULL,
  Amount         DECIMAL(10, 2) NOT NULL,
  Fine_Date      DATE           NOT NULL,
  Payment_Status ENUM('Paid', 'Pending') NOT NULL DEFAULT 'Pending',
  Note           VARCHAR(255)   NULL,
  PRIMARY KEY (Fine_ID),
  CONSTRAINT fk_fine_member
    FOREIGN KEY (Member_ID) REFERENCES Member (Member_ID)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  INDEX idx_fine_member (Member_ID),
  INDEX idx_fine_status (Payment_Status)
) ENGINE=InnoDB;

-- 4. User_Account Table (Supports Login Module & Administrator User Management)
CREATE TABLE IF NOT EXISTS User_Account (
  User_ID          VARCHAR(32)  NOT NULL,
  Username         VARCHAR(64)  NOT NULL,
  Full_Name        VARCHAR(120) NOT NULL,
  Email            VARCHAR(150) NOT NULL,
  Password_Hash    VARCHAR(255) NOT NULL,
  Role             ENUM('Administrator', 'Librarian', 'Member') NOT NULL,
  Linked_Member_ID VARCHAR(32)  NULL,
  Account_Status   ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  Last_Login       DATETIME     NULL,
  PRIMARY KEY (User_ID),
  UNIQUE KEY uq_user_username (Username),
  UNIQUE KEY uq_user_email (Email),
  CONSTRAINT fk_user_member
    FOREIGN KEY (Linked_Member_ID) REFERENCES Member (Member_ID)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 5. Activity_Log Table (Supports Administrator System Monitoring)
CREATE TABLE IF NOT EXISTS Activity_Log (
  Log_ID         VARCHAR(32)  NOT NULL,
  Timestamp      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Actor_Username VARCHAR(64)  NOT NULL,
  Actor_Role     ENUM('Administrator', 'Librarian', 'Member') NOT NULL,
  Action         VARCHAR(100) NOT NULL,
  Target_ID      VARCHAR(64)  NOT NULL,
  Details        VARCHAR(500) NOT NULL,
  PRIMARY KEY (Log_ID),
  INDEX idx_log_timestamp (Timestamp),
  INDEX idx_log_role (Actor_Role)
) ENGINE=InnoDB;

-- ============================================================================
-- Realistic VVITU Seed Records
-- ============================================================================

INSERT IGNORE INTO Member (Member_ID, Member_Name, Department, Email, Phone, Member_Type) VALUES
  ('2025DADBT10168', 'Aasritha',          'CSE (Data Science)', 'aasritha.168@vvitu.ac.in',       '9848010168', 'Student'),
  ('2025DADBT10169', 'Hemanth Sai',       'CSE (Data Science)', 'hemanthsai.169@vvitu.ac.in',     '9848010169', 'Student'),
  ('2025DADBT10170', 'Krishna',           'CSE (Data Science)', 'krishna.170@vvitu.ac.in',        '9848010170', 'Student'),
  ('2025DADBT10171', 'Subhash',           'CSE (Data Science)', 'subhash.171@vvitu.ac.in',        '9848010171', 'Student'),
  ('2025DADBT10172', 'Sai',               'CSE (Data Science)', 'sai.172@vvitu.ac.in',            '9848010172', 'Student'),
  ('VVITU-FAC-001',  'Mr. B. Avinash',    'CSE',                'avinash.b@vvitu.ac.in',          '9866120401', 'Faculty'),
  ('VVITU-FAC-014',  'Dr. K. Padmavathi', 'CSE (AI)',           'padmavathi.k@vvitu.ac.in',       '9440281914', 'Faculty'),
  ('2024CSABT10042', 'Lakshmi Prasanna',  'CSE',                'lakshmiprasanna.042@vvitu.ac.in','9701450042', 'Student');

INSERT IGNORE INTO Membership (Membership_ID, Member_ID, Start_Date, Expiry_Date, Status) VALUES
  ('MEM-2026-001', '2025DADBT10168', '2026-07-01', '2027-06-30', 'Active'),
  ('MEM-2026-002', '2025DADBT10169', '2026-07-01', '2027-06-30', 'Active'),
  ('MEM-2026-003', '2025DADBT10170', '2025-12-10', '2026-12-10', 'Active'),
  ('MEM-2026-004', '2025DADBT10171', '2025-10-15', '2026-10-15', 'Expired'),
  ('MEM-2026-005', '2025DADBT10172', '2026-08-01', '2027-07-31', 'Active'),
  ('MEM-2026-006', 'VVITU-FAC-001',  '2026-06-01', '2028-05-31', 'Active'),
  ('MEM-2026-007', 'VVITU-FAC-014',  '2025-12-15', '2026-12-15', 'Active'),
  ('MEM-2026-008', '2024CSABT10042', '2025-09-01', '2026-09-01', 'Expired');

INSERT IGNORE INTO Fine_Payment (Fine_ID, Member_ID, Amount, Fine_Date, Payment_Status, Note) VALUES
  ('FINE-2026-001', '2025DADBT10169',  75.00, '2026-11-09', 'Pending', 'Late membership renewal administrative fee'),
  ('FINE-2026-002', '2025DADBT10169',  50.00, '2026-09-24', 'Paid',    'Library ID card re-issuance charge'),
  ('FINE-2026-003', '2025DADBT10171', 150.00, '2026-11-15', 'Pending', 'Overdue reading room clearance fine'),
  ('FINE-2026-004', '2024CSABT10042', 200.00, '2026-10-26', 'Pending', 'Expired membership penalty fee'),
  ('FINE-2026-005', '2025DADBT10168',  40.00, '2026-10-13', 'Paid',    'Reference material late clearance');
