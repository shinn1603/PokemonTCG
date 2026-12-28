package com.pokevault.modules.promotion;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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

    @PutMapping("/api/v1/admin/vouchers/{id}")
    public ApiResponse<PromotionService.VoucherResponse> adminUpdateVoucher(
            @PathVariable Long id,
            @Valid @RequestBody PromotionService.CreateVoucherRequest req) {
        return ApiResponse.ok("Cập nhật voucher thành công", promotionService.updateVoucher(id, req));
    }

    @DeleteMapping("/api/v1/admin/vouchers/{id}")
    public ApiResponse<Void> adminDeleteVoucher(@PathVariable Long id) {
        promotionService.deleteVoucher(id);
        return ApiResponse.ok("Đã xóa voucher", null);
    }

    @GetMapping("/api/v1/admin/flash-sales")
    public ApiResponse<List<PromotionService.FlashSaleResponse>> adminListFlashSales() {
        return ApiResponse.ok(promotionService.listAdminFlashSales());
    }

    @PostMapping("/api/v1/admin/flash-sales")
    public ApiResponse<PromotionService.FlashSaleResponse> adminCreateFlashSale(
            @Valid @RequestBody PromotionService.CreateFlashSaleRequest req) {
        return ApiResponse.ok("Tạo đợt Flash Sale thành công", promotionService.createFlashSale(req));
    }

    @PutMapping("/api/v1/admin/flash-sales/{id}")
    public ApiResponse<PromotionService.FlashSaleResponse> adminUpdateFlashSale(
            @PathVariable Long id,
            @Valid @RequestBody PromotionService.UpdateFlashSaleRequest req) {
        return ApiResponse.ok("Cập nhật đợt Flash Sale thành công", promotionService.updateFlashSale(id, req));
    }

    @PatchMapping("/api/v1/admin/flash-sales/{id}/toggle")
    public ApiResponse<PromotionService.FlashSaleResponse> adminToggleFlashSale(@PathVariable Long id) {
        return ApiResponse.ok("Đã cập nhật trạng thái Flash Sale", promotionService.toggleFlashSaleActive(id));
    }

    @DeleteMapping("/api/v1/admin/flash-sales/{id}")
    public ApiResponse<Map<String, Object>> adminDeleteFlashSale(@PathVariable Long id) {
        Map<String, Object> result = promotionService.deleteOrDeactivateFlashSale(id);
        return ApiResponse.ok((String) result.get("message"), result);
    }
}
