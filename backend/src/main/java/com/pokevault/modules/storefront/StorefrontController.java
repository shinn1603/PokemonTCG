package com.pokevault.modules.storefront;

import com.pokevault.common.ApiResponse;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class StorefrontController {

    private final StorefrontConfigService service;

    public StorefrontController(StorefrontConfigService service) {
        this.service = service;
    }

    // ==================== PUBLIC ====================

    @GetMapping("/storefront/config")
    public ApiResponse<StorefrontConfigService.PublicStorefrontConfig> getPublicConfig() {
        return ApiResponse.ok(service.getPublicConfig());
    }

    @GetMapping("/storefront/policies")
    public ApiResponse<List<StorefrontConfigService.StorePolicyDto>> getPublicPolicies() {
        return ApiResponse.ok(service.getActivePolicies());
    }

    @GetMapping("/storefront/faqs")
    public ApiResponse<List<StorefrontConfigService.SupportFaqDto>> getPublicFaqs() {
        return ApiResponse.ok(service.getActiveFaqs());
    }

    // ==================== ADMIN CMS ====================

    @GetMapping("/admin/storefront/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<StorefrontConfigService.StoreSettingDto>> listSettings() {
        return ApiResponse.ok(service.listAllSettings());
    }

    @PutMapping("/admin/storefront/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<StorefrontConfigService.StoreSettingDto>> updateSettings(@RequestBody Map<String, String> updates) {
        return ApiResponse.ok("Đã cập nhật cấu hình cửa hàng", service.updateSettingsBatch(updates));
    }

    @GetMapping("/admin/storefront/shipping-zones")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<StorefrontConfigService.ShippingZoneDto>> listShippingZones() {
        return ApiResponse.ok(service.listAllShippingZones());
    }

    @PostMapping("/admin/storefront/shipping-zones")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.ShippingZoneDto> createShippingZone(@Valid @RequestBody StorefrontConfigService.SaveShippingZoneRequest req) {
        return ApiResponse.ok("Đã thêm khu vực vận chuyển", service.saveShippingZone(null, req));
    }

    @PutMapping("/admin/storefront/shipping-zones/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.ShippingZoneDto> updateShippingZone(@PathVariable Long id,
                                                                                   @Valid @RequestBody StorefrontConfigService.SaveShippingZoneRequest req) {
        return ApiResponse.ok("Đã cập nhật khu vực vận chuyển", service.saveShippingZone(id, req));
    }

    @DeleteMapping("/admin/storefront/shipping-zones/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deleteShippingZone(@PathVariable Long id) {
        service.deleteShippingZone(id);
        return ApiResponse.ok("Đã xóa khu vực vận chuyển", null);
    }

    @GetMapping("/admin/storefront/policies")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<StorefrontConfigService.StorePolicyDto>> listPolicies() {
        return ApiResponse.ok(service.listAllPolicies());
    }

    @PostMapping("/admin/storefront/policies")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.StorePolicyDto> createPolicy(@Valid @RequestBody StorefrontConfigService.SavePolicyRequest req) {
        return ApiResponse.ok("Đã thêm chính sách mới", service.savePolicy(null, req));
    }

    @PutMapping("/admin/storefront/policies/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.StorePolicyDto> updatePolicy(@PathVariable Long id,
                                                                            @Valid @RequestBody StorefrontConfigService.SavePolicyRequest req) {
        return ApiResponse.ok("Đã cập nhật chính sách", service.savePolicy(id, req));
    }

    @DeleteMapping("/admin/storefront/policies/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deletePolicy(@PathVariable Long id) {
        service.deletePolicy(id);
        return ApiResponse.ok("Đã xóa chính sách", null);
    }

    @GetMapping("/admin/storefront/faqs")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<List<StorefrontConfigService.SupportFaqDto>> listFaqs() {
        return ApiResponse.ok(service.listAllFaqs());
    }

    @PostMapping("/admin/storefront/faqs")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.SupportFaqDto> createFaq(@Valid @RequestBody StorefrontConfigService.SaveFaqRequest req) {
        return ApiResponse.ok("Đã thêm câu hỏi hỗ trợ", service.saveFaq(null, req));
    }

    @PutMapping("/admin/storefront/faqs/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<StorefrontConfigService.SupportFaqDto> updateFaq(@PathVariable Long id,
                                                                        @Valid @RequestBody StorefrontConfigService.SaveFaqRequest req) {
        return ApiResponse.ok("Đã cập nhật câu hỏi hỗ trợ", service.saveFaq(id, req));
    }

    @DeleteMapping("/admin/storefront/faqs/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Void> deleteFaq(@PathVariable Long id) {
        service.deleteFaq(id);
        return ApiResponse.ok("Đã xóa câu hỏi hỗ trợ", null);
    }
}
