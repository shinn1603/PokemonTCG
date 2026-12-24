package com.pokevault.modules.catalog;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @PostMapping("/sets")
    public ApiResponse<CatalogDtos.SetResponse> createSet(@Valid @RequestBody CatalogDtos.CreateSetRequest req) {
        return ApiResponse.ok("Tạo Set TCG thành công", catalogService.createSet(req));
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

    @PatchMapping("/variants/{variantId}")
    public ApiResponse<CatalogDtos.VariantResponse> updateVariant(
            @PathVariable Long variantId,
            @Valid @RequestBody CatalogDtos.UpdateVariantStockPriceRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        String actor = staff != null ? staff.getEmail() : "ADMIN";
        return ApiResponse.ok("Cập nhật biến thể thành công", catalogService.updateVariant(variantId, req, actor));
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
