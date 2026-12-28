package com.pokevault.modules.catalog;

import com.pokevault.modules.promotion.FlashSaleItem;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class CatalogDtos {
    private CatalogDtos() {}

    public record SetResponse(
            Long id,
            String code,
            String name,
            String series,
            LocalDate releaseDate,
            Integer totalCards,
            String logoUrl,
            String symbolUrl
    ) {
        public static SetResponse from(TcgSet s) {
            if (s == null) return null;
            return new SetResponse(s.getId(), s.getCode(), s.getName(), s.getSeries(),
                    s.getReleaseDate(), s.getTotalCards(), s.getLogoUrl(), s.getSymbolUrl());
        }
    }

    public record CardMetadataResponse(
            String cardNumber,
            String rarity,
            String supertype,
            String subtypes,
            String pokemonType,
            Integer hp,
            String artist,
            String regulationMark,
            String externalApiId
    ) {
        public static CardMetadataResponse from(CardMetadata m) {
            if (m == null) return null;
            return new CardMetadataResponse(
                    m.getCardNumber(), m.getRarity(), m.getSupertype(), m.getSubtypes(),
                    m.getPokemonType(), m.getHp(), m.getArtist(), m.getRegulationMark(), m.getExternalApiId()
            );
        }
    }

    public record VariantResponse(
            Long id,
            String sku,
            String language,
            String finish,
            String cardCondition,
            String gradingCompany,
            String gradeScore,
            String certNumber,
            String certVerifyUrl,
            BigDecimal price,
            BigDecimal originalPrice,
            Integer availableStock,
            Integer reservedStock,
            Boolean active,
            String summaryLabel,
            BigDecimal flashSalePrice,
            LocalDateTime flashSaleEndTime,
            Integer flashSaleRemainingQuota,
            Integer flashSaleMaxPerUser
    ) {
        public static VariantResponse from(ProductVariant v) {
            return from(v, null);
        }

        public static VariantResponse from(ProductVariant v, FlashSaleItem activeFs) {
            String verifyUrl = null;
            if (v.getCertNumber() != null && !v.getCertNumber().isBlank() && v.getGradingCompany() != null) {
                verifyUrl = switch (v.getGradingCompany().toUpperCase()) {
                    case "PSA" -> "https://www.psacard.com/cert/" + v.getCertNumber();
                    case "CGC" -> "https://www.cgccards.com/certlookup/" + v.getCertNumber();
                    case "BGS" -> "https://www.beckett.com/grading/card-lookup?item_id=" + v.getCertNumber();
                    default -> null;
                };
            }
            return new VariantResponse(
                    v.getId(), v.getSku(), v.getLanguage(), v.getFinish(), v.getCardCondition(),
                    v.getGradingCompany(), v.getGradeScore(), v.getCertNumber(), verifyUrl,
                    v.getPrice(), v.getOriginalPrice(), v.getAvailableStock(), v.getReservedStock(),
                    v.getActive(), v.buildSummaryLabel(),
                    activeFs != null ? activeFs.getSalePrice() : null,
                    activeFs != null && activeFs.getFlashSale() != null ? activeFs.getFlashSale().getEndTime() : null,
                    activeFs != null ? activeFs.getRemainingQuota() : null,
                    activeFs != null ? activeFs.getMaxPerUser() : null
            );
        }
    }

    public record ProductImageResponse(Long id, Long variantId, String url, String imageType, Integer sortOrder) {
        public static ProductImageResponse from(ProductImage img) {
            return new ProductImageResponse(img.getId(), img.getVariantId(), img.getUrl(), img.getImageType(), img.getSortOrder());
        }
    }

    public record ProductSummaryResponse(
            Long id,
            String slug,
            String name,
            ProductType productType,
            SetResponse set,
            String baseImageUrl,
            Boolean featured,
            Boolean preorder,
            LocalDate expectedReleaseDate,
            Integer soldCount,
            BigDecimal ratingAvg,
            Integer reviewCount,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer totalAvailableStock,
            CardMetadataResponse cardMetadata,
            List<VariantResponse> variants
    ) {}

    public record ProductDetailResponse(
            Long id,
            String slug,
            String name,
            ProductType productType,
            SetResponse set,
            String shortDescription,
            String description,
            String baseImageUrl,
            Boolean active,
            Boolean featured,
            Boolean preorder,
            LocalDate expectedReleaseDate,
            Integer packCount,
            Integer soldCount,
            BigDecimal ratingAvg,
            Integer reviewCount,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Integer totalAvailableStock,
            CardMetadataResponse cardMetadata,
            List<VariantResponse> variants,
            List<ProductImageResponse> images
    ) {}

    public record AutocompleteItem(
            Long id,
            String slug,
            String name,
            ProductType productType,
            String setName,
            String cardNumber,
            String rarity,
            String imageUrl,
            BigDecimal minPrice
    ) {}

    public record FilterMetadataResponse(
            List<SetResponse> sets,
            List<String> rarities,
            List<String> languages,
            List<String> conditions,
            List<String> gradingCompanies
    ) {}

    // Admin Requests
    public record CreateSetRequest(
            @NotBlank String code,
            @NotBlank String name,
            @NotBlank String series,
            LocalDate releaseDate,
            Integer totalCards,
            String logoUrl,
            String symbolUrl
    ) {}

    public record CardMetadataRequest(
            String cardNumber,
            String rarity,
            String supertype,
            String subtypes,
            String pokemonType,
            Integer hp,
            String artist,
            String regulationMark,
            String externalApiId
    ) {}

    public record VariantRequest(
            @NotBlank String sku,
            @NotBlank String language,
            @NotBlank String finish,
            @NotBlank String cardCondition,
            String gradingCompany,
            String gradeScore,
            String certNumber,
            @NotNull @DecimalMin("1000") BigDecimal price,
            BigDecimal originalPrice,
            @NotNull @Min(0) Integer availableStock,
            Integer lowStockThreshold
    ) {}

    public record UpsertProductRequest(
            @NotBlank String name,
            String slug,
            @NotNull ProductType productType,
            Long setId,
            String shortDescription,
            String description,
            String baseImageUrl,
            Boolean featured,
            Boolean preorder,
            LocalDate expectedReleaseDate,
            Integer packCount,
            CardMetadataRequest cardMetadata,
            List<VariantRequest> variants,
            List<String> extraImageUrls
    ) {}

    public record UpdateVariantStockPriceRequest(
            @DecimalMin("1000") BigDecimal price,
            BigDecimal originalPrice,
            @Min(0) Integer availableStock,
            Boolean active,
            String note
    ) {}

    public record TcgApiCardPreview(
            String externalId,
            String name,
            String setCode,
            String setName,
            String series,
            String cardNumber,
            String rarity,
            String supertype,
            String subtypes,
            String pokemonType,
            Integer hp,
            String artist,
            String imageUrl,
            BigDecimal suggestedVndPrice
    ) {}

    public record ImportTcgCardRequest(
            @NotBlank String externalId,
            @NotBlank String name,
            @NotBlank String setCode,
            @NotBlank String setName,
            String series,
            String cardNumber,
            String rarity,
            String supertype,
            String subtypes,
            String pokemonType,
            Integer hp,
            String artist,
            String imageUrl,
            @NotBlank String language,
            @NotBlank String finish,
            @NotBlank String cardCondition,
            @NotNull @DecimalMin("1000") BigDecimal price,
            @NotNull @Min(1) Integer stock
    ) {}
}
