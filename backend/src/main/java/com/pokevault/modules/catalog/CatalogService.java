package com.pokevault.modules.catalog;

import com.pokevault.common.BusinessException;
import com.pokevault.common.PageResponse;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.*;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.*;

@Service
public class CatalogService {

    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final TcgSetRepository setRepository;
    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;

    public CatalogService(ProductRepository productRepository,
                          ProductVariantRepository variantRepository,
                          TcgSetRepository setRepository,
                          WishlistRepository wishlistRepository,
                          UserRepository userRepository) {
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.setRepository = setRepository;
        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<CatalogDtos.ProductSummaryResponse> searchProducts(
            String keyword,
            ProductType productType,
            Long setId,
            String rarity,
            String language,
            String condition,
            String gradingCompany,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Boolean preorder,
            Boolean featured,
            Boolean inStockOnly,
            String sortBy,
            int page,
            int size
    ) {
        Specification<Product> spec = (root, query, cb) -> {
            query.distinct(true);
            List<Predicate> preds = new ArrayList<>();
            preds.add(cb.isTrue(root.get("active")));

            if (keyword != null && !keyword.isBlank()) {
                String pattern = "%" + keyword.trim().toLowerCase() + "%";
                Join<Product, CardMetadata> meta = root.join("cardMetadata", JoinType.LEFT);
                Join<Product, TcgSet> set = root.join("tcgSet", JoinType.LEFT);
                preds.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(cb.coalesce(meta.get("cardNumber"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(meta.get("rarity"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(set.get("name"), "")), pattern)
                ));
            }
            if (productType != null) {
                preds.add(cb.equal(root.get("productType"), productType));
            }
            if (setId != null) {
                preds.add(cb.equal(root.get("tcgSet").get("id"), setId));
            }
            if (Boolean.TRUE.equals(preorder)) {
                preds.add(cb.isTrue(root.get("preorder")));
            }
            if (Boolean.TRUE.equals(featured)) {
                preds.add(cb.isTrue(root.get("featured")));
            }
            if (rarity != null && !rarity.isBlank()) {
                Join<Product, CardMetadata> meta = root.join("cardMetadata", JoinType.LEFT);
                preds.add(cb.equal(cb.lower(meta.get("rarity")), rarity.trim().toLowerCase()));
            }

            boolean needVariantJoin = (language != null && !language.isBlank())
                    || (condition != null && !condition.isBlank())
                    || (gradingCompany != null && !gradingCompany.isBlank())
                    || minPrice != null || maxPrice != null || Boolean.TRUE.equals(inStockOnly);
            if (needVariantJoin) {
                Join<Product, ProductVariant> v = root.join("variants", JoinType.INNER);
                preds.add(cb.isTrue(v.get("active")));
                if (language != null && !language.isBlank()) {
                    preds.add(cb.equal(cb.upper(v.get("language")), language.trim().toUpperCase()));
                }
                if (condition != null && !condition.isBlank()) {
                    preds.add(cb.equal(cb.upper(v.get("cardCondition")), condition.trim().toUpperCase()));
                }
                if (gradingCompany != null && !gradingCompany.isBlank()) {
                    preds.add(cb.equal(cb.upper(v.get("gradingCompany")), gradingCompany.trim().toUpperCase()));
                }
                if (minPrice != null) {
                    preds.add(cb.greaterThanOrEqualTo(v.get("price"), minPrice));
                }
                if (maxPrice != null) {
                    preds.add(cb.lessThanOrEqualTo(v.get("price"), maxPrice));
                }
                if (Boolean.TRUE.equals(inStockOnly)) {
                    preds.add(cb.greaterThan(v.get("availableStock"), 0));
                }
            }

            return cb.and(preds.toArray(new Predicate[0]));
        };

        Sort sort = switch (sortBy != null ? sortBy : "newest") {
            case "best_selling" -> Sort.by(Sort.Direction.DESC, "soldCount", "id");
            case "rating" -> Sort.by(Sort.Direction.DESC, "ratingAvg", "reviewCount");
            case "name_asc" -> Sort.by(Sort.Direction.ASC, "name");
            default -> Sort.by(Sort.Direction.DESC, "featured", "createdAt");
        };

        Pageable pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 60), sort);
        Page<Product> productPage = productRepository.findAll(spec, pageable);

        List<CatalogDtos.ProductSummaryResponse> mapped = new ArrayList<>(productPage.getContent().stream()
                .map(this::toSummary)
                .toList());

        if ("price_asc".equals(sortBy)) {
            mapped.sort(Comparator.comparing(CatalogDtos.ProductSummaryResponse::minPrice, Comparator.nullsLast(Comparator.naturalOrder())));
        } else if ("price_desc".equals(sortBy)) {
            mapped.sort(Comparator.comparing(CatalogDtos.ProductSummaryResponse::minPrice, Comparator.nullsLast(Comparator.reverseOrder())));
        }

        return new PageResponse<>(
                mapped,
                productPage.getNumber(),
                productPage.getSize(),
                productPage.getTotalElements(),
                productPage.getTotalPages(),
                productPage.hasNext()
        );
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.AutocompleteItem> autocomplete(String q) {
        if (q == null || q.trim().length() < 2) return List.of();
        return productRepository.searchAutocomplete(q.trim()).stream()
                .limit(8)
                .map(p -> new CatalogDtos.AutocompleteItem(
                        p.getId(),
                        p.getSlug(),
                        p.getName(),
                        p.getProductType(),
                        p.getTcgSet() != null ? p.getTcgSet().getName() : null,
                        p.getCardMetadata() != null ? p.getCardMetadata().getCardNumber() : null,
                        p.getCardMetadata() != null ? p.getCardMetadata().getRarity() : null,
                        p.getBaseImageUrl(),
                        minPrice(p)
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public CatalogDtos.ProductDetailResponse getProductDetail(String slug) {
        Product p = productRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm: " + slug));
        return toDetail(p);
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductDetailResponse> compareProducts(List<Long> ids) {
        if (ids == null || ids.isEmpty()) return List.of();
        List<Long> limited = ids.stream().distinct().limit(4).toList();
        return productRepository.findAllById(limited).stream().map(this::toDetail).toList();
    }

    @Transactional(readOnly = true)
    public CatalogDtos.FilterMetadataResponse getFilterMetadata() {
        List<CatalogDtos.SetResponse> sets = setRepository.findAllByOrderByReleaseDateDesc()
                .stream().map(CatalogDtos.SetResponse::from).toList();
        return new CatalogDtos.FilterMetadataResponse(
                sets,
                List.of("Special Illustration Rare", "Illustration Rare", "Hyper Rare", "Ultra Rare", "Double Rare", "Holo Rare", "Promo"),
                List.of("EN", "JP", "CN", "KR"),
                List.of("NM", "LP", "MP", "HP", "SEALED", "GRADED", "NEW"),
                List.of("PSA", "BGS", "CGC")
        );
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductSummaryResponse> getWishlist(Long userId) {
        return wishlistRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(w -> toSummary(w.getProduct()))
                .toList();
    }

    @Transactional
    public Map<String, Object> toggleWishlist(Long userId, Long productId) {
        Optional<WishlistItem> existing = wishlistRepository.findByUserIdAndProductId(userId, productId);
        if (existing.isPresent()) {
            wishlistRepository.delete(existing.get());
            return Map.of("wishlisted", false);
        }
        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy user"));
        Product product = productRepository.findById(productId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        WishlistItem item = new WishlistItem();
        item.setUser(user);
        item.setProduct(product);
        wishlistRepository.save(item);
        return Map.of("wishlisted", true);
    }

    // ================= ADMIN OPERATIONS =================

    @Transactional(readOnly = true)
    public List<CatalogDtos.SetResponse> listAllSets() {
        return setRepository.findAllByOrderByReleaseDateDesc().stream().map(CatalogDtos.SetResponse::from).toList();
    }

    @Transactional
    public CatalogDtos.SetResponse createSet(CatalogDtos.CreateSetRequest req) {
        if (setRepository.findByCodeIgnoreCase(req.code().trim()).isPresent()) {
            throw new BusinessException("Mã Set đã tồn tại: " + req.code());
        }
        TcgSet set = new TcgSet();
        set.setCode(req.code().trim().toUpperCase());
        set.setName(req.name().trim());
        set.setSeries(req.series().trim());
        set.setReleaseDate(req.releaseDate());
        set.setTotalCards(req.totalCards());
        set.setLogoUrl(req.logoUrl());
        set.setSymbolUrl(req.symbolUrl());
        return CatalogDtos.SetResponse.from(setRepository.save(set));
    }

    @Transactional(readOnly = true)
    public List<CatalogDtos.ProductDetailResponse> adminListProducts() {
        return productRepository.findAll(Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(this::toDetail)
                .toList();
    }

    @Transactional
    public CatalogDtos.ProductDetailResponse createProduct(CatalogDtos.UpsertProductRequest req) {
        Product p = new Product();
        String slug = (req.slug() != null && !req.slug().isBlank()) ? toSlug(req.slug()) : uniqueSlug(req.name());
        if (productRepository.existsBySlug(slug)) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }
        p.setSlug(slug);
        applyProductFields(p, req);
        p = productRepository.save(p);
        return toDetail(p);
    }

    @Transactional
    public CatalogDtos.ProductDetailResponse updateProduct(Long productId, CatalogDtos.UpsertProductRequest req) {
        Product p = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm #" + productId));
        applyProductFields(p, req);
        return toDetail(productRepository.save(p));
    }

    @Transactional
    public CatalogDtos.VariantResponse updateVariant(Long variantId, CatalogDtos.UpdateVariantStockPriceRequest req) {
        ProductVariant v = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể #" + variantId));
        if (req.price() != null) v.setPrice(req.price());
        if (req.originalPrice() != null) v.setOriginalPrice(req.originalPrice());
        if (req.availableStock() != null) v.setAvailableStock(req.availableStock());
        if (req.active() != null) v.setActive(req.active());
        return CatalogDtos.VariantResponse.from(variantRepository.save(v));
    }

    @Transactional
    public CatalogDtos.ProductDetailResponse importFromTcgApi(CatalogDtos.ImportTcgCardRequest req) {
        TcgSet set = setRepository.findByCodeIgnoreCase(req.setCode().trim())
                .orElseGet(() -> {
                    TcgSet s = new TcgSet();
                    s.setCode(req.setCode().trim().toUpperCase());
                    s.setName(req.setName().trim());
                    s.setSeries(req.series() != null && !req.series().isBlank() ? req.series().trim() : "Scarlet & Violet");
                    return setRepository.save(s);
                });

        Product p = new Product();
        String title = req.name().trim() + (req.cardNumber() != null ? " #" + req.cardNumber() : "") + " (" + set.getName() + ")";
        p.setSlug(uniqueSlug(title));
        p.setName(title);
        p.setProductType(ProductType.SINGLE);
        p.setTcgSet(set);
        p.setShortDescription("Thẻ chính hãng " + req.name() + " thuộc bộ " + set.getName() + " • Độ hiếm " + (req.rarity() != null ? req.rarity() : "Standard"));
        p.setDescription("Sản phẩm được import chính thức từ dữ liệu chuẩn Pokémon TCG. Đóng gói bảo vệ 4 lớp (Sleeve + Toploader + Bìa cứng + Xốp hơi).");
        p.setBaseImageUrl(req.imageUrl());
        p.setActive(true);
        p.setFeatured(false);
        p.setPreorder(false);

        CardMetadata meta = new CardMetadata();
        meta.setProduct(p);
        meta.setCardNumber(req.cardNumber());
        meta.setRarity(req.rarity());
        meta.setSupertype(req.supertype());
        meta.setSubtypes(req.subtypes());
        meta.setPokemonType(req.pokemonType());
        meta.setHp(req.hp());
        meta.setArtist(req.artist());
        meta.setExternalApiId(req.externalId());
        p.setCardMetadata(meta);

        ProductVariant v = new ProductVariant();
        v.setProduct(p);
        String sku = (req.setCode() + "-" + (req.cardNumber() != null ? req.cardNumber() : "CARD") + "-" + req.language() + "-" + req.cardCondition())
                .toUpperCase().replaceAll("[^A-Z0-9-]", "");
        if (variantRepository.existsBySku(sku)) {
            sku = sku + "-" + (System.currentTimeMillis() % 10000);
        }
        v.setSku(sku);
        v.setLanguage(req.language().toUpperCase());
        v.setFinish(req.finish().toUpperCase());
        v.setCardCondition(req.cardCondition().toUpperCase());
        v.setPrice(req.price());
        v.setOriginalPrice(req.price());
        v.setAvailableStock(req.stock());
        p.getVariants().add(v);

        if (req.imageUrl() != null && !req.imageUrl().isBlank()) {
            ProductImage img = new ProductImage();
            img.setProduct(p);
            img.setUrl(req.imageUrl());
            img.setImageType("STOCK_ART");
            img.setSortOrder(0);
            p.getImages().add(img);
        }

        return toDetail(productRepository.save(p));
    }

    private void applyProductFields(Product p, CatalogDtos.UpsertProductRequest req) {
        p.setName(req.name().trim());
        p.setProductType(req.productType());
        if (req.setId() != null) {
            TcgSet set = setRepository.findById(req.setId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy Set #" + req.setId()));
            p.setTcgSet(set);
        }
        p.setShortDescription(req.shortDescription());
        p.setDescription(req.description());
        p.setBaseImageUrl(req.baseImageUrl());
        if (req.featured() != null) p.setFeatured(req.featured());
        if (req.preorder() != null) p.setPreorder(req.preorder());
        p.setExpectedReleaseDate(req.expectedReleaseDate());
        p.setPackCount(req.packCount());

        if (req.cardMetadata() != null) {
            CardMetadata meta = p.getCardMetadata() != null ? p.getCardMetadata() : new CardMetadata();
            meta.setProduct(p);
            meta.setCardNumber(req.cardMetadata().cardNumber());
            meta.setRarity(req.cardMetadata().rarity());
            meta.setSupertype(req.cardMetadata().supertype());
            meta.setSubtypes(req.cardMetadata().subtypes());
            meta.setPokemonType(req.cardMetadata().pokemonType());
            meta.setHp(req.cardMetadata().hp());
            meta.setArtist(req.cardMetadata().artist());
            meta.setRegulationMark(req.cardMetadata().regulationMark());
            meta.setExternalApiId(req.cardMetadata().externalApiId());
            p.setCardMetadata(meta);
        }

        if (req.variants() != null && !req.variants().isEmpty()) {
            for (CatalogDtos.VariantRequest vr : req.variants()) {
                ProductVariant v = new ProductVariant();
                v.setProduct(p);
                v.setSku(vr.sku().trim().toUpperCase());
                v.setLanguage(vr.language().trim().toUpperCase());
                v.setFinish(vr.finish().trim().toUpperCase());
                v.setCardCondition(vr.cardCondition().trim().toUpperCase());
                v.setGradingCompany(vr.gradingCompany());
                v.setGradeScore(vr.gradeScore());
                v.setCertNumber(vr.certNumber());
                v.setPrice(vr.price());
                v.setOriginalPrice(vr.originalPrice() != null ? vr.originalPrice() : vr.price());
                v.setAvailableStock(vr.availableStock());
                if (vr.lowStockThreshold() != null) v.setLowStockThreshold(vr.lowStockThreshold());
                p.getVariants().add(v);
            }
        }

        if (req.extraImageUrls() != null) {
            int order = p.getImages().size();
            for (String url : req.extraImageUrls()) {
                if (url != null && !url.isBlank()) {
                    ProductImage img = new ProductImage();
                    img.setProduct(p);
                    img.setUrl(url.trim());
                    img.setImageType("REAL_FRONT");
                    img.setSortOrder(order++);
                    p.getImages().add(img);
                }
            }
        }
    }

    public CatalogDtos.ProductSummaryResponse toSummary(Product p) {
        List<ProductVariant> activeVariants = p.getVariants().stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive()))
                .toList();
        BigDecimal minP = activeVariants.stream().map(ProductVariant::getPrice).min(Comparator.naturalOrder()).orElse(BigDecimal.ZERO);
        BigDecimal maxP = activeVariants.stream().map(ProductVariant::getPrice).max(Comparator.naturalOrder()).orElse(BigDecimal.ZERO);
        int totalStock = activeVariants.stream().mapToInt(ProductVariant::getAvailableStock).sum();

        return new CatalogDtos.ProductSummaryResponse(
                p.getId(), p.getSlug(), p.getName(), p.getProductType(),
                CatalogDtos.SetResponse.from(p.getTcgSet()),
                p.getBaseImageUrl(), p.getFeatured(), p.getPreorder(), p.getExpectedReleaseDate(),
                p.getSoldCount(), p.getRatingAvg(), p.getReviewCount(),
                minP, maxP, totalStock,
                CatalogDtos.CardMetadataResponse.from(p.getCardMetadata()),
                activeVariants.stream().map(CatalogDtos.VariantResponse::from).toList()
        );
    }

    public CatalogDtos.ProductDetailResponse toDetail(Product p) {
        return new CatalogDtos.ProductDetailResponse(
                p.getId(), p.getSlug(), p.getName(), p.getProductType(),
                CatalogDtos.SetResponse.from(p.getTcgSet()),
                p.getShortDescription(), p.getDescription(), p.getBaseImageUrl(),
                p.getActive(), p.getFeatured(), p.getPreorder(), p.getExpectedReleaseDate(),
                p.getPackCount(), p.getSoldCount(), p.getRatingAvg(), p.getReviewCount(),
                CatalogDtos.CardMetadataResponse.from(p.getCardMetadata()),
                p.getVariants().stream().map(CatalogDtos.VariantResponse::from).toList(),
                p.getImages().stream().map(CatalogDtos.ProductImageResponse::from).toList()
        );
    }

    private BigDecimal minPrice(Product p) {
        return p.getVariants().stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive()))
                .map(ProductVariant::getPrice)
                .min(Comparator.naturalOrder())
                .orElse(BigDecimal.ZERO);
    }

    private String uniqueSlug(String input) {
        String base = toSlug(input);
        String candidate = base;
        int idx = 1;
        while (productRepository.existsBySlug(candidate)) {
            candidate = base + "-" + idx++;
        }
        return candidate;
    }

    private String toSlug(String input) {
        String norm = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace("đ", "d").replace("Đ", "D")
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        return norm.isBlank() ? "pokemon-card" : norm;
    }
}
