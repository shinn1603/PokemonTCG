package com.pokevault.modules.notification;

import com.pokevault.common.BusinessException;
import com.pokevault.config.AppProperties;
import com.pokevault.modules.order.EmailNotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;

@Service
public class OtpService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final OtpCodeRepository otpRepository;
    private final EmailNotificationService emailService;
    private final AppProperties appProperties;

    public OtpService(OtpCodeRepository otpRepository,
                      EmailNotificationService emailService,
                      AppProperties appProperties) {
        this.otpRepository = otpRepository;
        this.emailService = emailService;
        this.appProperties = appProperties;
    }

    public record OtpSendResult(
            String email,
            String purpose,
            String referenceCode,
            int expiresInSeconds,
            int cooldownSeconds,
            boolean mailEnabled,
            String devOtpCode
    ) {}

    @Transactional
    public OtpSendResult issueOtp(String rawEmail, String purpose, String referenceCode, String displayName, boolean enforceCooldown) {
        String email = rawEmail.trim().toLowerCase();
        String normPurpose = purpose.trim().toUpperCase();
        LocalDateTime now = LocalDateTime.now();

        if (enforceCooldown) {
            int cooldown = appProperties.getBusiness().getOtpResendCooldownSeconds();
            otpRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, normPurpose).ifPresent(last -> {
                long elapsed = Duration.between(last.getCreatedAt(), now).getSeconds();
                if (elapsed < cooldown) {
                    long remain = cooldown - elapsed;
                    throw new BusinessException("Vui lòng đợi " + remain + " giây trước khi yêu cầu gửi lại mã OTP");
                }
            });
        }

        // Invalidate previous active OTPs for same email & purpose
        List<OtpCode> activeList = otpRepository.findByEmailIgnoreCaseAndPurposeAndUsedFalse(email, normPurpose);
        for (OtpCode old : activeList) {
            if (referenceCode == null || referenceCode.equals(old.getReferenceCode())) {
                old.setUsed(true);
            }
        }
        if (!activeList.isEmpty()) {
            otpRepository.saveAll(activeList);
        }

        String rawCode = String.format("%06d", RANDOM.nextInt(1_000_000));
        int expiryMinutes = appProperties.getBusiness().getOtpExpiryMinutes();

        OtpCode entity = new OtpCode();
        entity.setEmail(email);
        entity.setPurpose(normPurpose);
        entity.setReferenceCode(referenceCode);
        entity.setCodeHash(hashOtp(email, normPurpose, rawCode));
        entity.setAttempts(0);
        entity.setMaxAttempts(5);
        entity.setUsed(false);
        entity.setExpiresAt(now.plusMinutes(expiryMinutes));
        otpRepository.save(entity);

        emailService.sendOtpEmail(email, normPurpose, rawCode, referenceCode, expiryMinutes, displayName);

        boolean mailLive = appProperties.getBusiness().isMailEnabled();
        return new OtpSendResult(
                email,
                normPurpose,
                referenceCode,
                expiryMinutes * 60,
                appProperties.getBusiness().getOtpResendCooldownSeconds(),
                mailLive,
                mailLive ? null : rawCode
        );
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void verifyAndConsume(String rawEmail, String purpose, String referenceCode, String rawOtp) {
        if (rawOtp == null || !rawOtp.trim().matches("^[0-9]{6}$")) {
            throw new BusinessException("Mã OTP phải gồm đúng 6 chữ số");
        }
        String email = rawEmail.trim().toLowerCase();
        String normPurpose = purpose.trim().toUpperCase();

        OtpCode otp = (referenceCode != null && !referenceCode.isBlank())
                ? otpRepository.findFirstByEmailIgnoreCaseAndPurposeAndReferenceCodeAndUsedFalseOrderByCreatedAtDesc(email, normPurpose, referenceCode)
                    .orElseThrow(() -> new BusinessException("Chưa có mã OTP hợp lệ. Vui lòng bấm gửi mã OTP mới"))
                : otpRepository.findFirstByEmailIgnoreCaseAndPurposeAndUsedFalseOrderByCreatedAtDesc(email, normPurpose)
                    .orElseThrow(() -> new BusinessException("Chưa có mã OTP hợp lệ. Vui lòng bấm gửi mã OTP mới"));

        if (otp.getExpiresAt().isBefore(LocalDateTime.now())) {
            otp.setUsed(true);
            otpRepository.save(otp);
            throw new BusinessException("Mã OTP đã hết hạn. Vui lòng yêu cầu gửi lại mã mới");
        }

        if (otp.getAttempts() >= otp.getMaxAttempts()) {
            otp.setUsed(true);
            otpRepository.save(otp);
            throw new BusinessException("Bạn đã nhập sai OTP quá " + otp.getMaxAttempts() + " lần. Vui lòng yêu cầu mã mới");
        }

        String expectedHash = hashOtp(email, normPurpose, rawOtp.trim());
        if (!expectedHash.equals(otp.getCodeHash())) {
            otp.setAttempts(otp.getAttempts() + 1);
            if (otp.getAttempts() >= otp.getMaxAttempts()) {
                otp.setUsed(true);
            }
            otpRepository.save(otp);
            int remaining = Math.max(0, otp.getMaxAttempts() - otp.getAttempts());
            throw new BusinessException(remaining > 0
                    ? "Mã OTP không chính xác (còn " + remaining + " lần thử)"
                    : "Bạn đã nhập sai quá số lần cho phép. Vui lòng yêu cầu mã OTP mới");
        }

        otp.setUsed(true);
        otpRepository.save(otp);
    }

    private String hashOtp(String email, String purpose, String code) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String payload = email + "|" + purpose + "|" + code + "|" + appProperties.getJwt().getSecret();
            return HexFormat.of().formatHex(md.digest(payload.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Cannot hash OTP", e);
        }
    }
}
