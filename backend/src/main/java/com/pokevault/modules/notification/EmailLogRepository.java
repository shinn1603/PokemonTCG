package com.pokevault.modules.notification;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EmailLogRepository extends JpaRepository<EmailLog, Long> {
    List<EmailLog> findTop50ByRecipientEmailIgnoreCaseOrderByCreatedAtDesc(String recipientEmail);
    List<EmailLog> findTop100ByOrderByCreatedAtDesc();
}
