package com.pokevault.modules.auth;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ApiResponse<AuthDtos.AuthResponse> register(@Valid @RequestBody AuthDtos.RegisterRequest req) {
        return ApiResponse.ok("Đăng ký thành công", authService.register(req));
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.AuthResponse> login(@Valid @RequestBody AuthDtos.LoginRequest req) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(req));
    }

    @PostMapping("/oauth/callback")
    public ApiResponse<AuthDtos.AuthResponse> oauthLogin(@Valid @RequestBody AuthDtos.OAuthLoginRequest req) {
        return ApiResponse.ok("Đăng nhập mạng xã hội thành công", authService.oauthLogin(req));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthDtos.AuthResponse> refresh(@Valid @RequestBody AuthDtos.RefreshRequest req) {
        return ApiResponse.ok(authService.refresh(req));
    }

    @PostMapping("/logout")
    public ApiResponse<Void> logout(@AuthenticationPrincipal CustomUserDetails user) {
        authService.logout(user.getId());
        return ApiResponse.ok("Đã đăng xuất", null);
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserProfileResponse> me(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(authService.getProfile(user.getId()));
    }

    @PutMapping("/me")
    public ApiResponse<AuthDtos.UserProfileResponse> updateProfile(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AuthDtos.UpdateProfileRequest req) {
        return ApiResponse.ok("Cập nhật hồ sơ thành công", authService.updateProfile(user.getId(), req));
    }

    @PutMapping("/me/password")
    public ApiResponse<Void> changePassword(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AuthDtos.ChangePasswordRequest req) {
        authService.changePassword(user.getId(), req);
        return ApiResponse.ok("Đổi mật khẩu thành công", null);
    }

    @GetMapping("/addresses")
    public ApiResponse<List<AuthDtos.AddressResponse>> listAddresses(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(authService.listAddresses(user.getId()));
    }

    @PostMapping("/addresses")
    public ApiResponse<AuthDtos.AddressResponse> createAddress(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AuthDtos.AddressRequest req) {
        return ApiResponse.ok("Thêm địa chỉ thành công", authService.createAddress(user.getId(), req));
    }

    @PutMapping("/addresses/{id}")
    public ApiResponse<AuthDtos.AddressResponse> updateAddress(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody AuthDtos.AddressRequest req) {
        return ApiResponse.ok("Cập nhật địa chỉ thành công", authService.updateAddress(user.getId(), id, req));
    }

    @DeleteMapping("/addresses/{id}")
    public ApiResponse<Void> deleteAddress(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        authService.deleteAddress(user.getId(), id);
        return ApiResponse.ok("Xóa địa chỉ thành công", null);
    }
}
