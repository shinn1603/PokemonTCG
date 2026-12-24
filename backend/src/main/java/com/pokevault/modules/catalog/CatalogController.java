package com.pokevault.modules.catalog;

import com.pokevault.common.ApiResponse;
import com.pokevault.common.PageResponse;
import com.pokevault.config.CustomUserDetails;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/catalog")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/products")
    public ApiResponse<PageResponse<CatalogDtos.ProductSummaryResponse>> listProducts(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) ProductType productType,
            @RequestParam(required = false) Long setId,
            @RequestParam(required = false) String rarity,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String condition,
            @RequestParam(required = false) String gradingCompany,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean preorder,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Boolean inStockOnly,
            @RequestParam(defaultValue = "newest") String sortBy,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "16") int size
    ) {
        return ApiResponse.ok(catalogService.searchProducts(
                q, productType, setId, rarity, language, condition, gradingCompany,
                minPrice, maxPrice, preorder, featured, inStockOnly, sortBy, page, size
        ));
    }

    @GetMapping("/autocomplete")
    public ApiResponse<List<CatalogDtos.AutocompleteItem>> autocomplete(@RequestParam String q) {
        return ApiResponse.ok(catalogService.autocomplete(q));
    }

    @GetMapping("/products/{slug}")
    public ApiResponse<CatalogDtos.ProductDetailResponse> detail(@PathVariable String slug) {
        return ApiResponse.ok(catalogService.getProductDetail(slug));
    }

    @GetMapping("/compare")
    public ApiResponse<List<CatalogDtos.ProductDetailResponse>> compare(@RequestParam List<Long> ids) {
        return ApiResponse.ok(catalogService.compareProducts(ids));
    }

    @GetMapping("/filters")
    public ApiResponse<CatalogDtos.FilterMetadataResponse> filters() {
        return ApiResponse.ok(catalogService.getFilterMetadata());
    }

    @GetMapping("/sets")
    public ApiResponse<List<CatalogDtos.SetResponse>> sets() {
        return ApiResponse.ok(catalogService.listAllSets());
    }

    @GetMapping("/wishlist")
    public ApiResponse<List<CatalogDtos.ProductSummaryResponse>> getWishlist(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(catalogService.getWishlist(user.getId()));
    }

    @PostMapping("/wishlist/{productId}")
    public ApiResponse<Map<String, Object>> toggleWishlist(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long productId) {
        return ApiResponse.ok(catalogService.toggleWishlist(user.getId(), productId));
    }
}
