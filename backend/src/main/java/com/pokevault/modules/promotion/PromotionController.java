package com.pokevault.modules.promotion;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class PromotionController {

    private final PromotionService promotionService;

    public PromotionController(PromotionService promotionService) {
        this.promotionService = promotionService;
    }

    @GetMapping("/api/v1/vouchers/public")
    public ApiResponse<List<PromotionService.VoucherResponse>> publicVouchers(
            @AuthenticationPrincipal CustomUserDetails user) {
        Long uid = user != null ? user.getId() : null;
        return ApiResponse.ok(promotionService.listPublicVouchers(uid));
    }

    @GetMapping("/api/v1/vouchers/my")
    public ApiResponse<List<PromotionService.VoucherResponse>> myVouchers(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(promotionService.listUserSavedVouchers(user.getId()));
    }

    @PostMapping("/api/v1/vouchers/save/{code}")
    public ApiResponse<Void> saveVoucher(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable String code) {
        promotionService.saveVoucherForUser(user.getId(), code);
        return ApiResponse.ok("Đã lưu voucher vào ví của bạn", null);
    }

    @GetMapping("/api/v1/flash-sales")
    public ApiResponse<List<PromotionService.FlashSaleResponse>> listFlashSales() {
        return ApiResponse.ok(promotionService.listFlashSales());
    }

    // Admin endpoints
    @GetMapping("/api/v1/admin/vouchers")
    public ApiResponse<List<PromotionService.VoucherResponse>> adminListVouchers() {
        return ApiResponse.ok(promotionService.listAdminVouchers());
    }

    @PostMapping("/api/v1/admin/vouchers")
    public ApiResponse<PromotionService.VoucherResponse> adminCreateVoucher(
            @Valid @RequestBody PromotionService.CreateVoucherRequest req) {
        return ApiResponse.ok("Tạo voucher thành công", promotionService.createVoucher(req));
    }

    @PatchMapping("/api/v1/admin/vouchers/{id}/toggle")
    public ApiResponse<PromotionService.VoucherResponse> adminToggleVoucher(@PathVariable Long id) {
        return ApiResponse.ok(promotionService.toggleVoucherActive(id));
    }

    @PostMapping("/api/v1/admin/flash-sales")
    public ApiResponse<PromotionService.FlashSaleResponse> adminCreateFlashSale(
            @Valid @RequestBody PromotionService.CreateFlashSaleRequest req) {
        return ApiResponse.ok("Tạo đợt Flash Sale thành công", promotionService.createFlashSale(req));
    }
}
