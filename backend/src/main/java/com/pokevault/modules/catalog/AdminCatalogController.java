package com.pokevault.modules.catalog;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/catalog")
public class AdminCatalogController {

    private final CatalogService catalogService;
    private final PokemonTcgApiService tcgApiService;

    public AdminCatalogController(CatalogService catalogService, PokemonTcgApiService tcgApiService) {
        this.catalogService = catalogService;
        this.tcgApiService = tcgApiService;
    }

    @GetMapping("/products")
    public ApiResponse<List<CatalogDtos.ProductDetailResponse>> listAll() {
        return ApiResponse.ok(catalogService.adminListProducts());
    }

    @GetMapping("/sets")
    public ApiResponse<List<CatalogDtos.SetResponse>> listSets() {
        return ApiResponse.ok(catalogService.listAllSets());
    }

    @PostMapping("/sets")
    public ApiResponse<CatalogDtos.SetResponse> createSet(@Valid @RequestBody CatalogDtos.CreateSetRequest req) {
        return ApiResponse.ok("Tạo Set TCG thành công", catalogService.createSet(req));
    }

    @PutMapping("/sets/{id}")
    public ApiResponse<CatalogDtos.SetResponse> updateSet(
            @PathVariable Long id,
            @Valid @RequestBody CatalogDtos.CreateSetRequest req) {
        return ApiResponse.ok("Cập nhật Set TCG thành công", catalogService.updateSet(id, req));
    }

    @DeleteMapping("/sets/{id}")
    public ApiResponse<Void> deleteSet(@PathVariable Long id) {
        catalogService.deleteSet(id);
        return ApiResponse.ok("Đã xóa Set TCG", null);
    }

    @PostMapping("/products")
    public ApiResponse<CatalogDtos.ProductDetailResponse> createProduct(@Valid @RequestBody CatalogDtos.UpsertProductRequest req) {
        return ApiResponse.ok("Tạo sản phẩm thành công", catalogService.createProduct(req));
    }

    @PutMapping("/products/{id}")
    public ApiResponse<CatalogDtos.ProductDetailResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody CatalogDtos.UpsertProductRequest req) {
        return ApiResponse.ok("Cập nhật sản phẩm thành công", catalogService.updateProduct(id, req));
    }

    @PatchMapping("/products/{id}/toggle")
    public ApiResponse<CatalogDtos.ProductDetailResponse> toggleProduct(@PathVariable Long id) {
        return ApiResponse.ok("Đã cập nhật trạng thái hiển thị sản phẩm", catalogService.toggleProductActive(id));
    }

    @DeleteMapping("/products/{id}")
    public ApiResponse<Map<String, Object>> deleteProduct(@PathVariable Long id) {
        Map<String, Object> result = catalogService.deleteOrDeactivateProduct(id);
        return ApiResponse.ok((String) result.get("message"), result);
    }

    @PostMapping("/products/{productId}/variants")
    public ApiResponse<CatalogDtos.VariantResponse> addVariant(
            @PathVariable Long productId,
            @Valid @RequestBody CatalogDtos.VariantRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        String actor = staff != null ? staff.getEmail() : "ADMIN";
        return ApiResponse.ok("Đã thêm biến thể SKU mới", catalogService.addVariantToProduct(productId, req, actor));
    }

    @PatchMapping("/variants/{variantId}")
    public ApiResponse<CatalogDtos.VariantResponse> updateVariant(
            @PathVariable Long variantId,
            @Valid @RequestBody CatalogDtos.UpdateVariantStockPriceRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        String actor = staff != null ? staff.getEmail() : "ADMIN";
        CatalogDtos.UpdateVariantStockPriceRequest effectiveReq = req;
        if (staff != null && staff.getRole() != com.pokevault.modules.auth.RoleName.ADMIN) {
            effectiveReq = new CatalogDtos.UpdateVariantStockPriceRequest(null, null, req.availableStock(), null, req.note());
        }
        return ApiResponse.ok("Cập nhật biến thể thành công", catalogService.updateVariant(variantId, effectiveReq, actor));
    }

    @DeleteMapping("/variants/{variantId}")
    public ApiResponse<Map<String, Object>> deleteVariant(@PathVariable Long variantId) {
        Map<String, Object> result = catalogService.deleteOrDeactivateVariant(variantId);
        return ApiResponse.ok((String) result.get("message"), result);
    }

    @GetMapping("/tcg-api/search")
    public ApiResponse<List<CatalogDtos.TcgApiCardPreview>> searchTcgApi(@RequestParam String q) {
        return ApiResponse.ok(tcgApiService.searchExternalCards(q));
    }

    @PostMapping("/tcg-api/import")
    public ApiResponse<CatalogDtos.ProductDetailResponse> importTcgCard(@Valid @RequestBody CatalogDtos.ImportTcgCardRequest req) {
        return ApiResponse.ok("Import thẻ từ Pokémon TCG API thành công", catalogService.importFromTcgApi(req));
    }
}
