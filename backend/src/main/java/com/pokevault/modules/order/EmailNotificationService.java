package com.pokevault.modules.order;

import com.pokevault.config.AppProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {
    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final JavaMailSender mailSender;
    private final AppProperties appProperties;

    public EmailNotificationService(JavaMailSender mailSender, AppProperties appProperties) {
        this.mailSender = mailSender;
        this.appProperties = appProperties;
    }

    @Async
    public void sendOrderStatusEmail(String toEmail, String orderCode, String subjectTitle, String bodyText) {
        if (!appProperties.getBusiness().isMailEnabled()) {
            log.info("[MAIL-SIMULATED] To={} | Subject=[PokéVault] {} - {} | Body={}",
                    toEmail, subjectTitle, orderCode, bodyText);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setTo(toEmail);
            msg.setFrom("no-reply@pokevault.vn");
            msg.setSubject("[PokéVault TCG] " + subjectTitle + " - Đơn hàng " + orderCode);
            msg.setText(bodyText);
            mailSender.send(msg);
        } catch (Exception ex) {
            log.warn("Không gửi được email tới {} cho đơn {}: {}", toEmail, orderCode, ex.getMessage());
        }
    }
}
