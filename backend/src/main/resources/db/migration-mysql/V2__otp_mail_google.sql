-- ============================================================================
-- V2: Email Verification, OTP Codes, Transactional Email Logs & Google OAuth
-- MySQL 8.0 InnoDB utf8mb4
-- ============================================================================

ALTER TABLE users ADD COLUMN email_verified BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE users SET email_verified = TRUE;

CREATE TABLE otp_codes (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(180) NOT NULL,
    purpose         VARCHAR(40)  NOT NULL,
    reference_code  VARCHAR(80),
    code_hash       VARCHAR(255) NOT NULL,
    attempts        INT          NOT NULL DEFAULT 0,
    max_attempts    INT          NOT NULL DEFAULT 5,
    used            BOOLEAN      NOT NULL DEFAULT FALSE,
    expires_at      DATETIME(6)  NOT NULL,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_otp_lookup (email, purpose, used, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE email_logs (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_email VARCHAR(180) NOT NULL,
    subject         VARCHAR(255) NOT NULL,
    mail_type       VARCHAR(40)  NOT NULL,
    reference_code  VARCHAR(80),
    plain_summary   VARCHAR(1000),
    html_content    LONGTEXT     NOT NULL,
    delivery_status VARCHAR(30)  NOT NULL DEFAULT 'SIMULATED',
    error_message   VARCHAR(500),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    INDEX idx_email_logs_recipient (recipient_email, created_at),
    INDEX idx_email_logs_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
