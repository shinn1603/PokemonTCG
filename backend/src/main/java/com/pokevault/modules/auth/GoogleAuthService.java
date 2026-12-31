package com.pokevault.modules.auth;

import com.pokevault.common.BusinessException;
import com.pokevault.config.AppProperties;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;

@Service
public class GoogleAuthService {

    private final AppProperties appProperties;
    private final RestClient restClient;

    public GoogleAuthService(AppProperties appProperties) {
        this.appProperties = appProperties;
        this.restClient = RestClient.create();
    }

    public record GoogleUserInfo(
            String sub,
            String email,
            String fullName,
            String avatarUrl,
            boolean emailVerified
    ) {}

    @SuppressWarnings("unchecked")
    public GoogleUserInfo verifyIdToken(String idToken) {
        if (!appProperties.getGoogle().isConfigured()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST,
                    "Chưa cấu hình Google OAuth Client ID trên server (app.google.client-id)");
        }
        if (idToken == null || idToken.isBlank()) {
            throw new BusinessException(HttpStatus.BAD_REQUEST, "Thiếu Google ID Token");
        }

        Map<String, Object> payload;
        try {
            String url = "https://oauth2.googleapis.com/tokeninfo?id_token="
                    + URLEncoder.encode(idToken.trim(), StandardCharsets.UTF_8);
            payload = restClient.get().uri(url).retrieve().body(Map.class);
        } catch (Exception ex) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Xác thực Google ID Token thất bại hoặc token đã hết hạn");
        }

        if (payload == null || payload.get("email") == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Google ID Token không chứa thông tin email hợp lệ");
        }

        String aud = String.valueOf(payload.getOrDefault("aud", ""));
        if (!appProperties.getGoogle().getClientId().trim().equals(aud)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Google ID Token không khớp Client ID của ứng dụng");
        }

        String iss = String.valueOf(payload.getOrDefault("iss", ""));
        if (!"https://accounts.google.com".equals(iss) && !"accounts.google.com".equals(iss)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Nguồn phát hành Google Token không hợp lệ");
        }

        boolean verified = "true".equalsIgnoreCase(String.valueOf(payload.getOrDefault("email_verified", "false")));
        if (!verified) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Tài khoản Google chưa xác thực email");
        }

        String email = String.valueOf(payload.get("email")).trim().toLowerCase();
        String sub = String.valueOf(payload.getOrDefault("sub", ""));
        String name = String.valueOf(payload.getOrDefault("name", email.split("@")[0]));
        String picture = payload.get("picture") != null ? String.valueOf(payload.get("picture")) : null;

        return new GoogleUserInfo(sub, email, name, picture, true);
    }
}
