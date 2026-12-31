package com.pokevault.modules.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class AuthDtos {
    private AuthDtos() {}

    public record SendOtpRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email,
            String fullName
    ) {}

    public record ResetPasswordRequest(
            @NotBlank @Email String email,
            @NotBlank(message = "Vui lòng nhập mã OTP 6 số") String otpCode,
            @NotBlank @Size(min = 6, max = 100, message = "Mật khẩu mới tối thiểu 6 ký tự") String newPassword
    ) {}

    public record GoogleLoginRequest(
            @NotBlank(message = "Thiếu Google ID Token") String idToken
    ) {}

    public record AuthConfigResponse(
            String googleClientId,
            boolean googleConfigured,
            boolean mailEnabled,
            int otpExpiryMinutes,
            int otpResendCooldownSeconds
    ) {}

    public record RegisterRequest(
            @NotBlank(message = "Email không được để trống")
            @Email(message = "Email không hợp lệ")
            String email,
            @NotBlank(message = "Mật khẩu không được để trống")
            @Size(min = 6, max = 100, message = "Mật khẩu phải từ 6 ký tự trở lên")
            String password,
            @NotBlank(message = "Họ tên không được để trống")
            String fullName,
            @Pattern(regexp = "^$|^(03|05|07|08|09)[0-9]{8}$", message = "Số điện thoại Việt Nam phải gồm 10 chữ số hợp lệ")
            String phone,
            @NotBlank(message = "Vui lòng nhập mã OTP xác thực email")
            String otpCode
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record OAuthLoginRequest(
            @NotBlank String provider,
            @NotBlank @Email String email,
            @NotBlank String fullName,
            String avatarUrl,
            String oauthId
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Họ tên không được để trống") String fullName,
            @Pattern(regexp = "^$|^(03|05|07|08|09)[0-9]{8}$", message = "Số điện thoại không hợp lệ") String phone,
            String avatarUrl
    ) {}

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 6, max = 100) String newPassword
    ) {}

    public record AddressRequest(
            @NotBlank String receiverName,
            @NotBlank @Pattern(regexp = "^(03|05|07|08|09)[0-9]{8}$", message = "Số điện thoại Việt Nam phải gồm 10 chữ số hợp lệ") String phone,
            @NotBlank String province,
            @NotBlank String district,
            @NotBlank String ward,
            @NotBlank String streetAddress,
            Boolean isDefault
    ) {}

    public record UserProfileResponse(
            Long id,
            String email,
            String fullName,
            String phone,
            String avatarUrl,
            RoleName role,
            Long pointBalance,
            Boolean emailVerified,
            String oauthProvider,
            LocalDateTime createdAt
    ) {
        public static UserProfileResponse from(User u) {
            return new UserProfileResponse(
                    u.getId(), u.getEmail(), u.getFullName(), u.getPhone(),
                    u.getAvatarUrl(), u.getRole(), u.getPointBalance(),
                    u.getEmailVerified(), u.getOauthProvider(), u.getCreatedAt()
            );
        }
    }

    public record AuthResponse(
            String accessToken,
            String refreshToken,
            UserProfileResponse user
    ) {}

    public record AddressResponse(
            Long id,
            String receiverName,
            String phone,
            String province,
            String district,
            String ward,
            String streetAddress,
            String fullAddress,
            Boolean isDefault
    ) {
        public static AddressResponse from(UserAddress a) {
            return new AddressResponse(
                    a.getId(), a.getReceiverName(), a.getPhone(), a.getProvince(),
                    a.getDistrict(), a.getWard(), a.getStreetAddress(),
                    a.formatFullAddress(), a.getIsDefault()
            );
        }
    }
}
