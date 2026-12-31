package com.pokevault.modules.auth;

import com.pokevault.common.ApiResponse;
import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.CustomUserDetails;
import com.pokevault.modules.loyalty.LoyaltyService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/users")
public class AdminUserController {

    private final UserRepository userRepository;
    private final LoyaltyService loyaltyService;
    private final RefreshTokenRepository refreshTokenRepository;

    public AdminUserController(UserRepository userRepository,
                               LoyaltyService loyaltyService,
                               RefreshTokenRepository refreshTokenRepository) {
        this.userRepository = userRepository;
        this.loyaltyService = loyaltyService;
        this.refreshTokenRepository = refreshTokenRepository;
    }

    public record AdminUserDto(
            Long id, String email, String fullName, String phone,
            RoleName role, Long pointBalance, Boolean active, LocalDateTime createdAt
    ) {
        static AdminUserDto from(User u) {
            return new AdminUserDto(u.getId(), u.getEmail(), u.getFullName(), u.getPhone(),
                    u.getRole(), u.getPointBalance(), u.getActive(), u.getCreatedAt());
        }
    }

    public record UpdateRoleRequest(@NotNull RoleName role) {}
    public record AdjustPointsRequest(@NotNull Long delta, @NotBlank String note) {}

    @GetMapping
    public ApiResponse<List<AdminUserDto>> listUsers() {
        return ApiResponse.ok(userRepository.findAllByOrderByCreatedAtDesc().stream().map(AdminUserDto::from).toList());
    }

    @PatchMapping("/{id}/toggle-active")
    @Transactional
    public ApiResponse<AdminUserDto> toggleActive(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails admin) {
        if (admin != null && id.equals(admin.getId())) {
            throw new BusinessException("Không thể tự khóa tài khoản đang đăng nhập");
        }
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng #" + id));
        u.setActive(!Boolean.TRUE.equals(u.getActive()));
        User saved = userRepository.save(u);
        if (!Boolean.TRUE.equals(saved.getActive())) {
            refreshTokenRepository.deleteByUserId(saved.getId());
        }
        return ApiResponse.ok(Boolean.TRUE.equals(saved.getActive()) ? "Đã mở khóa tài khoản" : "Đã khóa tài khoản",
                AdminUserDto.from(saved));
    }

    @PatchMapping("/{id}/role")
    @Transactional
    public ApiResponse<AdminUserDto> updateRole(
            @PathVariable Long id,
            @Valid @RequestBody UpdateRoleRequest req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        if (admin != null && id.equals(admin.getId()) && req.role() != RoleName.ADMIN) {
            throw new BusinessException("Không thể tự hạ quyền tài khoản Admin đang đăng nhập");
        }
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng #" + id));
        u.setRole(req.role());
        return ApiResponse.ok("Đã cập nhật vai trò người dùng", AdminUserDto.from(userRepository.save(u)));
    }

    @PostMapping("/{id}/points")
    @Transactional
    public ApiResponse<AdminUserDto> adjustPoints(
            @PathVariable Long id,
            @Valid @RequestBody AdjustPointsRequest req,
            @AuthenticationPrincipal CustomUserDetails admin) {
        if (req.delta() == 0L) {
            throw new BusinessException("Số điểm điều chỉnh phải khác 0");
        }
        String actor = admin != null ? admin.getEmail() : "ADMIN";
        loyaltyService.adjustPoints(id, req.delta(), actor, req.note().trim());
        User u = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng #" + id));
        return ApiResponse.ok("Đã điều chỉnh điểm thưởng", AdminUserDto.from(u));
    }
}
