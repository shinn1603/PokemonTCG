package com.pokevault.modules.notification;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

@RestController
public class EmailLogController {

    private final EmailLogRepository emailLogRepository;

    public EmailLogController(EmailLogRepository emailLogRepository) {
        this.emailLogRepository = emailLogRepository;
    }

    public record EmailLogResponse(
            Long id,
            String recipientEmail,
            String subject,
            String mailType,
            String referenceCode,
            String plainSummary,
            String htmlContent,
            String deliveryStatus,
            String errorMessage,
            LocalDateTime createdAt
    ) {
        public static EmailLogResponse from(EmailLog e) {
            return new EmailLogResponse(
                    e.getId(), e.getRecipientEmail(), e.getSubject(), e.getMailType(),
                    e.getReferenceCode(), e.getPlainSummary(), e.getHtmlContent(),
                    e.getDeliveryStatus(), e.getErrorMessage(), e.getCreatedAt()
            );
        }
    }

    @GetMapping("/api/v1/notifications/emails/my")
    public ApiResponse<List<EmailLogResponse>> myEmails(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(
                emailLogRepository.findTop50ByRecipientEmailIgnoreCaseOrderByCreatedAtDesc(user.getEmail())
                        .stream().map(EmailLogResponse::from).toList()
        );
    }

    @GetMapping("/api/v1/admin/notifications/emails")
    public ApiResponse<List<EmailLogResponse>> allEmails() {
        return ApiResponse.ok(
                emailLogRepository.findTop100ByOrderByCreatedAtDesc()
                        .stream().map(EmailLogResponse::from).toList()
        );
    }
}
