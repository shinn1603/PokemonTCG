package com.pokevault.modules.order;

import com.pokevault.config.AppProperties;
import com.pokevault.modules.notification.EmailLog;
import com.pokevault.modules.notification.EmailLogRepository;
import com.pokevault.modules.payment.PaymentTransaction;
import com.pokevault.modules.storefront.StorefrontConfigService;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

@Service
public class EmailNotificationService {
    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);
    private static final DateTimeFormatter DT_FMT = DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy");

    private final JavaMailSender mailSender;
    private final AppProperties appProperties;
    private final EmailLogRepository emailLogRepository;
    private final StorefrontConfigService storefrontConfigService;

    public EmailNotificationService(JavaMailSender mailSender,
                                    AppProperties appProperties,
                                    EmailLogRepository emailLogRepository,
                                    StorefrontConfigService storefrontConfigService) {
        this.mailSender = mailSender;
        this.appProperties = appProperties;
        this.emailLogRepository = emailLogRepository;
        this.storefrontConfigService = storefrontConfigService;
    }

    public void sendOtpEmail(String toEmail, String purpose, String otpCode, String referenceCode, int expiryMinutes, String displayName) {
        String purposeLabel = switch (purpose) {
            case "REGISTER" -> "Xác thực đăng ký tài khoản";
            case "RESET_PASSWORD" -> "Khôi phục mật khẩu";
            case "ORDER_CONFIRM" -> "Xác thực đặt đơn hàng";
            case "PAYMENT_CONFIRM" -> "Xác thực thanh toán chuyển khoản" + (referenceCode != null ? " #" + referenceCode : "");
            default -> "Xác thực bảo mật";
        };

        String greeting = (displayName != null && !displayName.isBlank()) ? "Xin chào " + escapeHtml(displayName) + "," : "Xin chào,";
        String body = """
                <p style="margin:0 0 12px;color:#333;font-size:14px;">%s</p>
                <p style="margin:0 0 16px;color:#555;font-size:13px;line-height:1.6;">
                  Bạn vừa yêu cầu mã OTP cho thao tác <strong>%s</strong> tại PokéVault Store. Vui lòng nhập mã xác thực bên dưới:
                </p>
                <div style="background:#FAFAFA;border:1px solid #111;padding:18px;text-align:center;margin:20px 0;">
                  <div style="font-size:11px;letter-spacing:2px;color:#666;text-transform:uppercase;margin-bottom:6px;">Mã xác thực OTP</div>
                  <div style="font-size:30px;font-weight:700;letter-spacing:8px;color:#000;font-family:monospace;">%s</div>
                  <div style="font-size:11px;color:#666;margin-top:8px;">Có hiệu lực trong <strong>%d phút</strong> · Không chia sẻ mã này cho bất kỳ ai.</div>
                </div>
                <p style="margin:0;color:#777;font-size:12px;">Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này hoặc đổi mật khẩu tài khoản ngay.</p>
                """.formatted(greeting, escapeHtml(purposeLabel), escapeHtml(otpCode), expiryMinutes);

        String subject = "[PokéVault] Mã OTP " + otpCode + " — " + purposeLabel;
        String summary = purposeLabel + " · Mã OTP: " + otpCode + " (hiệu lực " + expiryMinutes + " phút)";
        dispatchEmail(toEmail, subject, "OTP", referenceCode, summary, wrapLayout(purposeLabel, body));
    }

    public void sendWelcomeEmail(String toEmail, String fullName, boolean viaGoogle) {
        String methodNote = viaGoogle
                ? "Tài khoản của bạn đã được liên kết và xác thực qua Google."
                : "Email của bạn đã được xác thực thành công qua mã OTP.";
        String earnPct = String.format(Locale.US, "%.0f%%", storefrontConfigService.getPointEarnRate() * 100.0);
        String body = """
                <p style="margin:0 0 12px;color:#333;font-size:14px;">Xin chào <strong>%s</strong>,</p>
                <p style="margin:0 0 14px;color:#555;font-size:13px;line-height:1.6;">
                  Chào mừng bạn đến với <strong>%s</strong> — cửa hàng Pokémon TCG chính hãng. %s
                </p>
                <ul style="margin:0 0 16px;padding-left:18px;color:#555;font-size:13px;line-height:1.7;">
                  <li>Điểm danh mỗi ngày để nhận PokéPoint (1 điểm = 1₫).</li>
                  <li>Hoàn %s giá trị đơn hàng hoàn tất vào ví điểm thưởng.</li>
                  <li>Đóng gói chống cong 4 lớp (Sleeve, Toploader 35pt, bìa cứng, xốp hơi).</li>
                </ul>
                """.formatted(escapeHtml(fullName), escapeHtml(storefrontConfigService.getStoreName()), escapeHtml(methodNote), earnPct);
        dispatchEmail(toEmail, "[PokéVault] Chào mừng thành viên mới", "WELCOME", null,
                "Tài khoản " + fullName + " đã kích hoạt thành công.", wrapLayout("Chào mừng đến với PokéVault", body));
    }

    public void sendPasswordResetSuccessEmail(String toEmail, String fullName) {
        String body = """
                <p style="margin:0 0 12px;color:#333;font-size:14px;">Xin chào <strong>%s</strong>,</p>
                <p style="margin:0 0 12px;color:#555;font-size:13px;line-height:1.6;">
                  Mật khẩu tài khoản PokéVault của bạn vừa được thay đổi thành công. Toàn bộ phiên đăng nhập trước đó đã được đăng xuất để đảm bảo an toàn.
                </p>
                <p style="margin:0;color:#777;font-size:12px;">Nếu bạn không thực hiện thao tác này, vui lòng liên hệ Hotline %s ngay lập tức.</p>
                """.formatted(escapeHtml(fullName), escapeHtml(storefrontConfigService.getHotline()));
        dispatchEmail(toEmail, "[PokéVault] Thông báo đổi mật khẩu thành công", "PASSWORD_RESET", null,
                "Mật khẩu tài khoản đã được đặt lại thành công.", wrapLayout("Bảo mật tài khoản", body));
    }

    public void sendOrderCreatedEmail(Order order, PaymentTransaction tx) {
        StringBuilder rows = new StringBuilder();
        for (OrderItem oi : order.getItems()) {
            rows.append("""
                    <tr>
                      <td style="padding:8px 6px;border-bottom:1px solid #EAEAEA;font-size:12px;color:#111;">%s<br/><span style="color:#777;font-size:11px;">%s</span></td>
                      <td style="padding:8px 6px;border-bottom:1px solid #EAEAEA;font-size:12px;text-align:center;">%d</td>
                      <td style="padding:8px 6px;border-bottom:1px solid #EAEAEA;font-size:12px;text-align:right;font-weight:600;">%s</td>
                    </tr>
                    """.formatted(escapeHtml(oi.getProductName()), escapeHtml(oi.getVariantSummary()), oi.getQuantity(), formatVnd(oi.getLineTotal())));
        }

        String paymentBlock = "";
        if (!"COD".equalsIgnoreCase(order.getPaymentMethod()) && tx != null) {
            String expireStr = order.getPaymentExpiresAt() != null ? order.getPaymentExpiresAt().format(DT_FMT) : "15 phút";
            paymentBlock = """
                    <div style="background:#FAFAFA;border:1px solid #DDD;padding:14px;margin:16px 0;font-size:12px;color:#333;line-height:1.7;">
                      <div style="font-weight:700;color:#000;margin-bottom:6px;">Thông tin chuyển khoản %s (Giữ hàng đến %s)</div>
                      <div>Ngân hàng: <strong>%s</strong> · STK: <strong>%s</strong></div>
                      <div>Chủ tài khoản: <strong>%s</strong></div>
                      <div>Số tiền: <strong>%s</strong> · Nội dung: <code style="background:#FFF;border:1px solid #CCC;padding:2px 6px;">%s</code></div>
                    </div>
                    """.formatted(
                    escapeHtml(order.getPaymentMethod()),
                    escapeHtml(expireStr),
                    escapeHtml(storefrontConfigService.getVietQrBankId()),
                    escapeHtml(storefrontConfigService.getVietQrAccountNo()),
                    escapeHtml(storefrontConfigService.getVietQrAccountName()),
                    formatVnd(order.getGrandTotal()),
                    escapeHtml(tx.getTransferContent() != null ? tx.getTransferContent() : "POKEVAULT " + order.getOrderCode())
            );
        }

        String body = """
                <p style="margin:0 0 10px;color:#333;font-size:14px;">Xin chào <strong>%s</strong>,</p>
                <p style="margin:0 0 14px;color:#555;font-size:13px;">
                  PokéVault đã tiếp nhận đơn hàng <strong>#%s</strong> của bạn.
                </p>
                <div style="background:#FAFAFA;border:1px solid #EAEAEA;padding:12px;margin-bottom:14px;font-size:12px;color:#444;">
                  <div><strong>Người nhận:</strong> %s · %s</div>
                  <div><strong>Địa chỉ:</strong> %s</div>
                  <div><strong>Thanh toán:</strong> %s</div>
                </div>
                <table style="width:100%%;border-collapse:collapse;margin-bottom:14px;">
                  <thead>
                    <tr style="background:#FAFAFA;border-bottom:1px solid #CCC;font-size:11px;color:#666;">
                      <th style="padding:8px 6px;text-align:left;">Sản phẩm</th>
                      <th style="padding:8px 6px;text-align:center;">SL</th>
                      <th style="padding:8px 6px;text-align:right;">Thành tiền</th>
                    </tr>
                  </thead>
                  <tbody>%s</tbody>
                </table>
                <div style="font-size:12px;color:#444;line-height:1.7;text-align:right;">
                  <div>Tạm tính: <strong>%s</strong></div>
                  %s
                  %s
                  <div>Phí vận chuyển: <strong>+%s</strong>%s</div>
                  <div style="font-size:15px;color:#000;margin-top:6px;padding-top:6px;border-top:1px solid #111;">
                    Tổng thanh toán: <strong>%s</strong>
                  </div>
                </div>
                %s
                """.formatted(
                escapeHtml(order.getReceiverName()),
                escapeHtml(order.getOrderCode()),
                escapeHtml(order.getReceiverName()),
                escapeHtml(order.getReceiverPhone()),
                escapeHtml(order.getShippingAddressFull()),
                escapeHtml(order.getPaymentMethod()),
                rows.toString(),
                formatVnd(order.getSubtotal()),
                order.getVoucherDiscount() != null && order.getVoucherDiscount().compareTo(BigDecimal.ZERO) > 0
                        ? "<div>Mã giảm giá (" + escapeHtml(order.getVoucherCode()) + "): <strong>-" + formatVnd(order.getVoucherDiscount()) + "</strong></div>" : "",
                order.getPointDiscount() != null && order.getPointDiscount().compareTo(BigDecimal.ZERO) > 0
                        ? "<div>Điểm thưởng: <strong>-" + formatVnd(order.getPointDiscount()) + "</strong></div>" : "",
                formatVnd(order.getShippingFee()),
                order.getShippingDiscount() != null && order.getShippingDiscount().compareTo(BigDecimal.ZERO) > 0
                        ? " (giảm -" + formatVnd(order.getShippingDiscount()) + ")" : "",
                formatVnd(order.getGrandTotal()),
                paymentBlock
        );

        String subject = "[PokéVault] Xác nhận tiếp nhận đơn hàng #" + order.getOrderCode();
        String summary = "Đơn #" + order.getOrderCode() + " · Tổng thanh toán: " + formatVnd(order.getGrandTotal()) + " (" + order.getPaymentMethod() + ")";
        dispatchEmail(order.getUser().getEmail(), subject, "ORDER_CREATED", order.getOrderCode(), summary,
                wrapLayout("Xác nhận đơn hàng #" + order.getOrderCode(), body));
    }

    public void sendPaymentConfirmedEmail(Order order, String provider, String externalTxId) {
        String body = """
                <p style="margin:0 0 12px;color:#333;font-size:14px;">Xin chào <strong>%s</strong>,</p>
                <p style="margin:0 0 14px;color:#555;font-size:13px;line-height:1.6;">
                  Khoản thanh toán cho đơn hàng <strong>#%s</strong> đã được xác nhận thành công. Đơn hàng của bạn đang chuyển sang khâu đóng gói chuẩn TCG 4 lớp.
                </p>
                <div style="background:#FAFAFA;border:1px solid #111;padding:14px;font-size:12px;color:#333;line-height:1.7;">
                  <div>Phương thức: <strong>%s</strong></div>
                  <div>Mã giao dịch: <strong>%s</strong></div>
                  <div>Số tiền đã thanh toán: <strong>%s</strong></div>
                </div>
                """.formatted(
                escapeHtml(order.getReceiverName()),
                escapeHtml(order.getOrderCode()),
                escapeHtml(provider),
                escapeHtml(externalTxId != null ? externalTxId : "N/A"),
                formatVnd(order.getGrandTotal())
        );
        String subject = "[PokéVault] Biên nhận thanh toán thành công — Đơn #" + order.getOrderCode();
        String summary = "Đã thanh toán " + formatVnd(order.getGrandTotal()) + " qua " + provider + " (Mã GD: " + externalTxId + ")";
        dispatchEmail(order.getUser().getEmail(), subject, "PAYMENT_CONFIRMED", order.getOrderCode(), summary,
                wrapLayout("Thanh toán thành công", body));
    }

    public void sendOrderStatusEmail(String toEmail, String orderCode, String subjectTitle, String bodyText) {
        String body = """
                <p style="margin:0 0 12px;color:#333;font-size:14px;">Cập nhật đơn hàng <strong>#%s</strong></p>
                <p style="margin:0;color:#555;font-size:13px;line-height:1.6;">%s</p>
                """.formatted(escapeHtml(orderCode), escapeHtml(bodyText));
        String subject = "[PokéVault] " + subjectTitle + " — Đơn #" + orderCode;
        dispatchEmail(toEmail, subject, "ORDER_STATUS", orderCode, bodyText, wrapLayout(subjectTitle, body));
    }

    private void dispatchEmail(String toEmail, String subject, String mailType, String referenceCode, String plainSummary, String htmlContent) {
        EmailLog entry = new EmailLog();
        entry.setRecipientEmail(toEmail.trim().toLowerCase());
        entry.setSubject(subject);
        entry.setMailType(mailType);
        entry.setReferenceCode(referenceCode);
        entry.setPlainSummary(plainSummary != null && plainSummary.length() > 980 ? plainSummary.substring(0, 980) : plainSummary);
        entry.setHtmlContent(htmlContent);

        if (!appProperties.getBusiness().isMailEnabled()) {
            entry.setDeliveryStatus("SIMULATED");
            emailLogRepository.save(entry);
            log.info("[MAIL-SIMULATED] To={} | Type={} | Subject={} | Summary={}", toEmail, mailType, subject, plainSummary);
            return;
        }

        try {
            MimeMessage mime = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mime, true, "UTF-8");
            helper.setTo(toEmail);
            helper.setFrom(appProperties.getBusiness().getMailFrom());
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            mailSender.send(mime);
            entry.setDeliveryStatus("SENT_SMTP");
            log.info("[MAIL-SMTP-SENT] To={} | Type={} | Subject={}", toEmail, mailType, subject);
        } catch (Exception ex) {
            entry.setDeliveryStatus("FAILED");
            entry.setErrorMessage(ex.getMessage() != null && ex.getMessage().length() > 480 ? ex.getMessage().substring(0, 480) : ex.getMessage());
            log.warn("[MAIL-SMTP-FAILED] To={} | Subject={} | Error={}", toEmail, subject, ex.getMessage());
        }
        emailLogRepository.save(entry);
    }

    private String wrapLayout(String headerTitle, String innerHtml) {
        return """
                <div style="background:#F5F5F5;padding:24px 12px;font-family:Inter,Arial,sans-serif;">
                  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E5E5E5;">
                    <div style="background:#000000;color:#FFFFFF;padding:18px 24px;">
                      <div style="font-size:16px;font-weight:800;letter-spacing:1.5px;">%s</div>
                      <div style="font-size:12px;color:#CCCCCC;margin-top:4px;">%s</div>
                    </div>
                    <div style="padding:24px;">%s</div>
                    <div style="background:#FAFAFA;border-top:1px solid #EAEAEA;padding:14px 24px;font-size:11px;color:#777;text-align:center;">
                      %s · %s · Hotline: %s
                    </div>
                  </div>
                </div>
                """.formatted(
                escapeHtml(storefrontConfigService.getBrandShort()),
                escapeHtml(headerTitle),
                innerHtml,
                escapeHtml(storefrontConfigService.getStoreName()),
                escapeHtml(storefrontConfigService.getStoreAddress()),
                escapeHtml(storefrontConfigService.getHotline())
        );
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0₫";
        return String.format(Locale.forLanguageTag("vi-VN"), "%,d₫", amount.longValue());
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;");
    }
}
