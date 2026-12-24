package com.pokevault.modules.loyalty;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/loyalty")
public class LoyaltyController {

    private final LoyaltyService loyaltyService;

    public LoyaltyController(LoyaltyService loyaltyService) {
        this.loyaltyService = loyaltyService;
    }

    @GetMapping("/dashboard")
    public ApiResponse<LoyaltyService.LoyaltyDashboardResponse> dashboard(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(loyaltyService.getDashboard(user.getId()));
    }

    @PostMapping("/checkin")
    public ApiResponse<LoyaltyService.LoyaltyDashboardResponse> checkin(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Điểm danh nhận PokéPoint thành công!", loyaltyService.dailyCheckin(user.getId()));
    }
}
