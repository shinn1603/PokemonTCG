package com.pokevault.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private Jwt jwt = new Jwt();
    private Cors cors = new Cors();
    private Business business = new Business();
    private Google google = new Google();
    private VietQr vietqr = new VietQr();
    private TcgApi tcgApi = new TcgApi();

    public static class Jwt {
        private String secret;
        private long accessExpirationMs = 86400000L;
        private long refreshExpirationMs = 604800000L;

        public String getSecret() { return secret; }
        public void setSecret(String secret) { this.secret = secret; }
        public long getAccessExpirationMs() { return accessExpirationMs; }
        public void setAccessExpirationMs(long accessExpirationMs) { this.accessExpirationMs = accessExpirationMs; }
        public long getRefreshExpirationMs() { return refreshExpirationMs; }
        public void setRefreshExpirationMs(long refreshExpirationMs) { this.refreshExpirationMs = refreshExpirationMs; }
    }

    public static class Cors {
        private String allowedOrigins = "http://localhost:3000";

        public String getAllowedOrigins() { return allowedOrigins; }
        public void setAllowedOrigins(String allowedOrigins) { this.allowedOrigins = allowedOrigins; }
    }

    public static class Business {
        private BigDecimal codMaxAmount = BigDecimal.valueOf(3_000_000);
        private int reservationMinutes = 15;
        private int returnWindowDays = 7;
        private int maxPointDiscountPercent = 50;
        private double pointEarnRate = 0.01;
        private boolean mailEnabled = false;
        private String mailFrom = "no-reply@pokevault.vn";
        private int otpExpiryMinutes = 5;
        private int otpResendCooldownSeconds = 30;
        private boolean allowPaymentSimulate = true;

        public BigDecimal getCodMaxAmount() { return codMaxAmount; }
        public void setCodMaxAmount(BigDecimal codMaxAmount) { this.codMaxAmount = codMaxAmount; }
        public int getReservationMinutes() { return reservationMinutes; }
        public void setReservationMinutes(int reservationMinutes) { this.reservationMinutes = reservationMinutes; }
        public int getReturnWindowDays() { return returnWindowDays; }
        public void setReturnWindowDays(int returnWindowDays) { this.returnWindowDays = returnWindowDays; }
        public int getMaxPointDiscountPercent() { return maxPointDiscountPercent; }
        public void setMaxPointDiscountPercent(int maxPointDiscountPercent) { this.maxPointDiscountPercent = maxPointDiscountPercent; }
        public double getPointEarnRate() { return pointEarnRate; }
        public void setPointEarnRate(double pointEarnRate) { this.pointEarnRate = pointEarnRate; }
        public boolean isMailEnabled() { return mailEnabled; }
        public void setMailEnabled(boolean mailEnabled) { this.mailEnabled = mailEnabled; }
        public String getMailFrom() { return mailFrom; }
        public void setMailFrom(String mailFrom) { this.mailFrom = mailFrom; }
        public int getOtpExpiryMinutes() { return otpExpiryMinutes; }
        public void setOtpExpiryMinutes(int otpExpiryMinutes) { this.otpExpiryMinutes = otpExpiryMinutes; }
        public int getOtpResendCooldownSeconds() { return otpResendCooldownSeconds; }
        public void setOtpResendCooldownSeconds(int otpResendCooldownSeconds) { this.otpResendCooldownSeconds = otpResendCooldownSeconds; }
        public boolean isAllowPaymentSimulate() { return allowPaymentSimulate; }
        public void setAllowPaymentSimulate(boolean allowPaymentSimulate) { this.allowPaymentSimulate = allowPaymentSimulate; }
    }

    public static class Google {
        private String clientId = "";

        public String getClientId() { return clientId; }
        public void setClientId(String clientId) { this.clientId = clientId; }
        public boolean isConfigured() { return clientId != null && !clientId.isBlank(); }
    }

    public static class VietQr {
        private String bankId = "MB";
        private String accountNo = "0987654321";
        private String accountName = "POKEVAULT TCG STORE";
        private String webhookSecret = "pokevault-webhook-secret-2025";

        public String getBankId() { return bankId; }
        public void setBankId(String bankId) { this.bankId = bankId; }
        public String getAccountNo() { return accountNo; }
        public void setAccountNo(String accountNo) { this.accountNo = accountNo; }
        public String getAccountName() { return accountName; }
        public void setAccountName(String accountName) { this.accountName = accountName; }
        public String getWebhookSecret() { return webhookSecret; }
        public void setWebhookSecret(String webhookSecret) { this.webhookSecret = webhookSecret; }
    }

    public static class TcgApi {
        private String baseUrl = "https://api.pokemontcg.io/v2";
        private String apiKey = "";

        public String getBaseUrl() { return baseUrl; }
        public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
        public String getApiKey() { return apiKey; }
        public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    }

    public Jwt getJwt() { return jwt; }
    public void setJwt(Jwt jwt) { this.jwt = jwt; }
    public Cors getCors() { return cors; }
    public void setCors(Cors cors) { this.cors = cors; }
    public Business getBusiness() { return business; }
    public void setBusiness(Business business) { this.business = business; }
    public Google getGoogle() { return google; }
    public void setGoogle(Google google) { this.google = google; }
    public VietQr getVietqr() { return vietqr; }
    public void setVietqr(VietQr vietqr) { this.vietqr = vietqr; }
    public TcgApi getTcgApi() { return tcgApi; }
    public void setTcgApi(TcgApi tcgApi) { this.tcgApi = tcgApi; }
}
