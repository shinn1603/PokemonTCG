package com.pokevault.modules.storefront;

import com.pokevault.common.BusinessException;
import com.pokevault.common.JsonUtils;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.AppProperties;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductRepository;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class StorefrontConfigService {

    private final StoreSettingRepository settingRepository;
    private final ShippingZoneRepository shippingZoneRepository;
    private final StorePolicyRepository policyRepository;
    private final SupportFaqRepository faqRepository;
    private final ProductRepository productRepository;
    private final AppProperties appProperties;

    public StorefrontConfigService(StoreSettingRepository settingRepository,
                                   ShippingZoneRepository shippingZoneRepository,
                                   StorePolicyRepository policyRepository,
                                   SupportFaqRepository faqRepository,
                                   ProductRepository productRepository,
                                   AppProperties appProperties) {
        this.settingRepository = settingRepository;
        this.shippingZoneRepository = shippingZoneRepository;
        this.policyRepository = policyRepository;
        this.faqRepository = faqRepository;
        this.productRepository = productRepository;
        this.appProperties = appProperties;
    }

    // ==================== DTOs ====================

    public record HeroProductItem(
            Long id,
            String slug,
            String name,
            String setLabel,
            String imageUrl
    ) {}

    public record ShippingZoneDto(
            Long id,
            String provinceName,
            boolean metro,
            BigDecimal standardFee,
            String standardEta,
            boolean expressEnabled,
            BigDecimal expressFee,
            String expressEta,
            List<String> carriers,
            int sortOrder,
            boolean active
    ) {}

    public record StorePolicyDto(
            Long id,
            String slug,
            String title,
            String content,
            int sortOrder,
            boolean active,
            LocalDateTime updatedAt
    ) {}

    public record SupportFaqDto(
            Long id,
            String question,
            String keywords,
            String answer,
            String relatedProductType,
            boolean showAsQuickPrompt,
            int sortOrder,
            boolean active
    ) {}

    public record StoreSettingDto(
            String key,
            String value,
            String valueType,
            String groupName,
            String label,
            LocalDateTime updatedAt
    ) {}

    public record PublicStorefrontConfig(
            String storeName,
            String brandShort,
            String hotline,
            String contactEmail,
            String storeAddress,
            String storeCity,
            String heroTitle,
            String heroSubtitle,
            List<HeroProductItem> heroProducts,
            BigDecimal codMaxAmount,
            int reservationMinutes,
            int returnWindowDays,
            int maxPointDiscountPercent,
            double pointEarnRate,
            long reviewBasePoints,
            long reviewImageBonusPoints,
            long reviewVideoBonusPoints,
            List<Long> weeklyCheckinRewards,
            Map<String, String> packingNotes,
            List<ShippingZoneDto> shippingZones,
            List<String> carriers,
            List<StorePolicyDto> policies
    ) {}

    public record SaveShippingZoneRequest(
            @NotBlank String provinceName,
            boolean metro,
            @NotNull BigDecimal standardFee,
            @NotBlank String standardEta,
            boolean expressEnabled,
            BigDecimal expressFee,
            String expressEta,
            List<String> carriers,
            Integer sortOrder,
            Boolean active
    ) {}

    public record SavePolicyRequest(
            @NotBlank String slug,
            @NotBlank String title,
            @NotBlank String content,
            Integer sortOrder,
            Boolean active
    ) {}

    public record SaveFaqRequest(
            @NotBlank String question,
            @NotBlank String keywords,
            @NotBlank String answer,
            String relatedProductType,
            Boolean showAsQuickPrompt,
            Integer sortOrder,
            Boolean active
    ) {}

    // ==================== Typed Setting Getters ====================

    public String getString(String key, String fallback) {
        return settingRepository.findById(key)
                .map(StoreSetting::getSettingValue)
                .filter(v -> v != null && !v.isBlank())
                .orElse(fallback);
    }

    public int getInt(String key, int fallback) {
        return settingRepository.findById(key)
                .map(StoreSetting::getSettingValue)
                .map(v -> {
                    try { return Integer.parseInt(v.trim()); } catch (Exception e) { return fallback; }
                })
                .orElse(fallback);
    }

    public long getLong(String key, long fallback) {
        return settingRepository.findById(key)
                .map(StoreSetting::getSettingValue)
                .map(v -> {
                    try { return Long.parseLong(v.trim()); } catch (Exception e) { return fallback; }
                })
                .orElse(fallback);
    }

    public double getDouble(String key, double fallback) {
        return settingRepository.findById(key)
                .map(StoreSetting::getSettingValue)
                .map(v -> {
                    try { return Double.parseDouble(v.trim()); } catch (Exception e) { return fallback; }
                })
                .orElse(fallback);
    }

    public BigDecimal getBigDecimal(String key, BigDecimal fallback) {
        return settingRepository.findById(key)
                .map(StoreSetting::getSettingValue)
                .map(v -> {
                    try { return new BigDecimal(v.trim()); } catch (Exception e) { return fallback; }
                })
                .orElse(fallback);
    }

    public String getStoreName() { return getString("store_name", "PokéVault Store"); }
    public String getBrandShort() { return getString("brand_short", "POKÉVAULT"); }
    public String getHotline() { return getString("hotline", "0901 234 567"); }
    public String getContactEmail() { return getString("contact_email", "contact@pokevault.vn"); }
    public String getStoreAddress() { return getString("store_address", "01 Võ Văn Ngân, TP. Thủ Đức, TP. Hồ Chí Minh"); }
    public String getStoreCity() { return getString("store_city", "TP. Hồ Chí Minh"); }

    public BigDecimal getCodMaxAmount() {
        return getBigDecimal("cod_max_amount", appProperties.getBusiness().getCodMaxAmount());
    }

    public int getReservationMinutes() {
        return getInt("reservation_minutes", appProperties.getBusiness().getReservationMinutes());
    }

    public int getReturnWindowDays() {
        return getInt("return_window_days", appProperties.getBusiness().getReturnWindowDays());
    }

    public int getMaxPointDiscountPercent() {
        return getInt("max_point_discount_percent", appProperties.getBusiness().getMaxPointDiscountPercent());
    }

    public double getPointEarnRate() {
        return getDouble("point_earn_rate", appProperties.getBusiness().getPointEarnRate());
    }

    public long getReviewBasePoints() { return getLong("review_base_points", 300L); }
    public long getReviewImageBonusPoints() { return getLong("review_image_bonus_points", 300L); }
    public long getReviewVideoBonusPoints() { return getLong("review_video_bonus_points", 300L); }

    public String getVietQrBankId() { return getString("vietqr_bank_id", appProperties.getVietqr().getBankId()); }
    public String getVietQrAccountNo() { return getString("vietqr_account_no", appProperties.getVietqr().getAccountNo()); }
    public String getVietQrAccountName() { return getString("vietqr_account_name", appProperties.getVietqr().getAccountName()); }

    public long[] getWeeklyCheckinRewards() {
        String raw = getString("weekly_checkin_rewards", "100,100,200,200,300,300,1000");
        String[] parts = raw.split(",");
        List<Long> values = new ArrayList<>();
        for (String p : parts) {
            try {
                long v = Long.parseLong(p.trim());
                if (v > 0) values.add(v);
            } catch (Exception ignored) {}
        }
        if (values.size() != 7) {
            return new long[]{100L, 100L, 200L, 200L, 300L, 300L, 1000L};
        }
        long[] arr = new long[7];
        for (int i = 0; i < 7; i++) arr[i] = values.get(i);
        return arr;
    }

    public String interpolatePlaceholders(String template) {
        if (template == null) return "";
        NumberFormat nf = NumberFormat.getInstance(Locale.forLanguageTag("vi-VN"));
        String codStr = nf.format(getCodMaxAmount().longValue()) + "₫";
        return template
                .replace("{storeName}", getStoreName())
                .replace("{brandShort}", getBrandShort())
                .replace("{hotline}", getHotline())
                .replace("{contactEmail}", getContactEmail())
                .replace("{storeAddress}", getStoreAddress())
                .replace("{codMaxAmount}", codStr)
                .replace("{reservationMinutes}", String.valueOf(getReservationMinutes()))
                .replace("{returnWindowDays}", String.valueOf(getReturnWindowDays()));
    }

    // ==================== Public Storefront Read APIs ====================

    @Transactional(readOnly = true)
    public PublicStorefrontConfig getPublicConfig() {
        List<HeroProductItem> heroProducts = resolveHeroProducts();

        Map<String, String> packingNotes = new LinkedHashMap<>();
        packingNotes.put("SINGLE", getString("packing_note_SINGLE", ""));
        packingNotes.put("GRADED", getString("packing_note_GRADED", ""));
        packingNotes.put("SEALED", getString("packing_note_SEALED", ""));
        packingNotes.put("ACCESSORY", getString("packing_note_ACCESSORY", ""));

        List<ShippingZoneDto> zones = shippingZoneRepository.findByActiveTrueOrderBySortOrderAscProvinceNameAsc()
                .stream().map(this::toZoneDto).toList();

        LinkedHashSet<String> carriers = new LinkedHashSet<>();
        for (ShippingZoneDto z : zones) {
            carriers.addAll(z.carriers());
        }

        List<StorePolicyDto> policies = policyRepository.findByActiveTrueOrderBySortOrderAscIdAsc()
                .stream().map(p -> toPolicyDto(p, true)).toList();

        long[] weekly = getWeeklyCheckinRewards();
        List<Long> weeklyList = Arrays.stream(weekly).boxed().toList();

        return new PublicStorefrontConfig(
                getStoreName(),
                getBrandShort(),
                getHotline(),
                getContactEmail(),
                getStoreAddress(),
                getStoreCity(),
                getString("hero_title", "Scarlet & Violet — 151 & Prismatic Evolutions"),
                getString("hero_subtitle", "Thẻ lẻ chính hãng, sản phẩm nguyên seal và thẻ chấm điểm PSA / CGC."),
                heroProducts,
                getCodMaxAmount(),
                getReservationMinutes(),
                getReturnWindowDays(),
                getMaxPointDiscountPercent(),
                getPointEarnRate(),
                getReviewBasePoints(),
                getReviewImageBonusPoints(),
                getReviewVideoBonusPoints(),
                weeklyList,
                packingNotes,
                zones,
                new ArrayList<>(carriers),
                policies
        );
    }

    @Transactional(readOnly = true)
    public List<StorePolicyDto> getActivePolicies() {
        return policyRepository.findByActiveTrueOrderBySortOrderAscIdAsc()
                .stream().map(p -> toPolicyDto(p, true)).toList();
    }

    @Transactional(readOnly = true)
    public List<SupportFaqDto> getActiveFaqs() {
        return faqRepository.findByActiveTrueOrderBySortOrderAscIdAsc()
                .stream().map(f -> toFaqDto(f, true)).toList();
    }

    @Transactional(readOnly = true)
    public Optional<ShippingZone> findShippingZoneForProvince(String province) {
        if (province == null || province.isBlank()) return Optional.empty();
        String trimmed = province.trim();
        Optional<ShippingZone> exact = shippingZoneRepository.findByProvinceNameIgnoreCase(trimmed);
        if (exact.isPresent()) return exact;
        String lower = trimmed.toLowerCase();
        return shippingZoneRepository.findByActiveTrueOrderBySortOrderAscProvinceNameAsc().stream()
                .filter(z -> {
                    String zn = z.getProvinceName().toLowerCase();
                    return zn.contains(lower) || lower.contains(zn)
                            || (lower.contains("hcm") && zn.contains("hồ chí minh"))
                            || (lower.contains("ho chi minh") && zn.contains("hồ chí minh"))
                            || (lower.contains("ha noi") && zn.contains("hà nội"));
                })
                .findFirst();
    }

    private List<HeroProductItem> resolveHeroProducts() {
        String rawSlugs = getString("hero_product_slugs", "");
        List<HeroProductItem> list = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();

        if (!rawSlugs.isBlank()) {
            for (String s : rawSlugs.split(",")) {
                String slug = s.trim();
                if (slug.isEmpty()) continue;
                productRepository.findBySlug(slug).ifPresent(p -> {
                    if (Boolean.TRUE.equals(p.getActive()) && addedIds.add(p.getId())) {
                        list.add(toHeroItem(p));
                    }
                });
            }
        }

        if (list.size() < 3) {
            for (Product p : productRepository.findTop3ByActiveTrueAndFeaturedTrueOrderBySoldCountDesc()) {
                if (list.size() >= 3) break;
                if (addedIds.add(p.getId())) {
                    list.add(toHeroItem(p));
                }
            }
        }
        return list;
    }

    private HeroProductItem toHeroItem(Product p) {
        String setLabel = p.getTcgSet() != null
                ? p.getTcgSet().getName()
                : p.getProductType().name();
        return new HeroProductItem(
                p.getId(),
                p.getSlug(),
                p.getName(),
                setLabel,
                p.getBaseImageUrl()
        );
    }

    // ==================== Admin CRUD APIs ====================

    @Transactional(readOnly = true)
    public List<StoreSettingDto> listAllSettings() {
        return settingRepository.findAllByOrderByGroupNameAscSettingKeyAsc().stream()
                .map(s -> new StoreSettingDto(s.getSettingKey(), s.getSettingValue(), s.getValueType(),
                        s.getGroupName(), s.getLabel(), s.getUpdatedAt()))
                .toList();
    }

    @Transactional
    public List<StoreSettingDto> updateSettingsBatch(Map<String, String> updates) {
        if (updates == null || updates.isEmpty()) return listAllSettings();
        LocalDateTime now = LocalDateTime.now();
        for (Map.Entry<String, String> entry : updates.entrySet()) {
            String key = entry.getKey();
            String val = entry.getValue() != null ? entry.getValue().trim() : "";
            StoreSetting setting = settingRepository.findById(key).orElse(null);
            if (setting == null) continue;
            validateSettingValue(setting, val);
            setting.setSettingValue(val);
            setting.setUpdatedAt(now);
            settingRepository.save(setting);
        }
        return listAllSettings();
    }

    private void validateSettingValue(StoreSetting s, String val) {
        if ("NUMBER".equalsIgnoreCase(s.getValueType())) {
            try {
                long v = Long.parseLong(val);
                if (v < 0) throw new BusinessException("Giá trị '" + s.getLabel() + "' không được âm");
            } catch (NumberFormatException ex) {
                throw new BusinessException("Giá trị '" + s.getLabel() + "' phải là số nguyên hợp lệ");
            }
        } else if ("DECIMAL".equalsIgnoreCase(s.getValueType())) {
            try {
                double d = Double.parseDouble(val);
                if (d < 0 || d > 1) throw new BusinessException("Giá trị '" + s.getLabel() + "' phải nằm trong khoảng 0 đến 1");
            } catch (NumberFormatException ex) {
                throw new BusinessException("Giá trị '" + s.getLabel() + "' phải là số thập phân hợp lệ");
            }
        } else if ("weekly_checkin_rewards".equals(s.getSettingKey())) {
            String[] parts = val.split(",");
            if (parts.length != 7) {
                throw new BusinessException("Lịch thưởng điểm danh phải gồm đúng 7 giá trị cách nhau bởi dấu phẩy");
            }
            for (String p : parts) {
                try {
                    if (Long.parseLong(p.trim()) <= 0) throw new NumberFormatException();
                } catch (NumberFormatException ex) {
                    throw new BusinessException("Mỗi mốc điểm danh phải là số nguyên dương");
                }
            }
        }
    }

    @Transactional(readOnly = true)
    public List<ShippingZoneDto> listAllShippingZones() {
        return shippingZoneRepository.findAllByOrderBySortOrderAscProvinceNameAsc()
                .stream().map(this::toZoneDto).toList();
    }

    @Transactional
    public ShippingZoneDto saveShippingZone(Long id, SaveShippingZoneRequest req) {
        ShippingZone z = id != null
                ? shippingZoneRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy khu vực vận chuyển #" + id))
                : new ShippingZone();

        String province = req.provinceName().trim();
        shippingZoneRepository.findByProvinceNameIgnoreCase(province).ifPresent(existing -> {
            if (id == null || !existing.getId().equals(id)) {
                throw new BusinessException("Tỉnh/thành '" + province + "' đã tồn tại");
            }
        });

        z.setProvinceName(province);
        z.setMetro(req.metro());
        z.setStandardFee(req.standardFee().max(BigDecimal.ZERO));
        z.setStandardEta(req.standardEta().trim());
        z.setExpressEnabled(req.expressEnabled());
        z.setExpressFee(req.expressEnabled() && req.expressFee() != null ? req.expressFee().max(BigDecimal.ZERO) : BigDecimal.ZERO);
        z.setExpressEta(req.expressEnabled() ? (req.expressEta() != null ? req.expressEta().trim() : "2 - 4 giờ") : null);
        List<String> carriers = req.carriers() != null && !req.carriers().isEmpty()
                ? req.carriers().stream().map(String::trim).filter(s -> !s.isEmpty()).toList()
                : List.of("Giao Hàng Nhanh (GHN)");
        z.setCarriersJson(JsonUtils.toJson(carriers));
        if (req.sortOrder() != null) z.setSortOrder(req.sortOrder());
        if (req.active() != null) z.setActive(req.active());

        return toZoneDto(shippingZoneRepository.save(z));
    }

    @Transactional
    public void deleteShippingZone(Long id) {
        if (!shippingZoneRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy khu vực vận chuyển #" + id);
        }
        shippingZoneRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<StorePolicyDto> listAllPolicies() {
        return policyRepository.findAllByOrderBySortOrderAscIdAsc()
                .stream().map(p -> toPolicyDto(p, false)).toList();
    }

    @Transactional
    public StorePolicyDto savePolicy(Long id, SavePolicyRequest req) {
        StorePolicy p = id != null
                ? policyRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chính sách #" + id))
                : new StorePolicy();
        String slug = req.slug().trim().toLowerCase().replaceAll("[^a-z0-9-]", "-");
        policyRepository.findBySlug(slug).ifPresent(existing -> {
            if (id == null || !existing.getId().equals(id)) {
                throw new BusinessException("Slug chính sách '" + slug + "' đã tồn tại");
            }
        });
        p.setSlug(slug);
        p.setTitle(req.title().trim());
        p.setContent(req.content().trim());
        if (req.sortOrder() != null) p.setSortOrder(req.sortOrder());
        if (req.active() != null) p.setActive(req.active());
        p.setUpdatedAt(LocalDateTime.now());
        return toPolicyDto(policyRepository.save(p), false);
    }

    @Transactional
    public void deletePolicy(Long id) {
        if (!policyRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy chính sách #" + id);
        }
        policyRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<SupportFaqDto> listAllFaqs() {
        return faqRepository.findAllByOrderBySortOrderAscIdAsc()
                .stream().map(f -> toFaqDto(f, false)).toList();
    }

    @Transactional
    public SupportFaqDto saveFaq(Long id, SaveFaqRequest req) {
        SupportFaq f = id != null
                ? faqRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy câu hỏi #" + id))
                : new SupportFaq();
        f.setQuestion(req.question().trim());
        f.setKeywords(req.keywords().trim());
        f.setAnswer(req.answer().trim());
        f.setRelatedProductType(req.relatedProductType() != null && !req.relatedProductType().isBlank()
                ? req.relatedProductType().trim().toUpperCase() : null);
        if (req.showAsQuickPrompt() != null) f.setShowAsQuickPrompt(req.showAsQuickPrompt());
        if (req.sortOrder() != null) f.setSortOrder(req.sortOrder());
        if (req.active() != null) f.setActive(req.active());
        return toFaqDto(faqRepository.save(f), false);
    }

    @Transactional
    public void deleteFaq(Long id) {
        if (!faqRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy câu hỏi #" + id);
        }
        faqRepository.deleteById(id);
    }

    private ShippingZoneDto toZoneDto(ShippingZone z) {
        return new ShippingZoneDto(
                z.getId(), z.getProvinceName(), Boolean.TRUE.equals(z.getMetro()),
                z.getStandardFee(), z.getStandardEta(), Boolean.TRUE.equals(z.getExpressEnabled()),
                z.getExpressFee(), z.getExpressEta(), JsonUtils.fromJsonList(z.getCarriersJson()),
                z.getSortOrder(), Boolean.TRUE.equals(z.getActive())
        );
    }

    private StorePolicyDto toPolicyDto(StorePolicy p, boolean interpolate) {
        return new StorePolicyDto(
                p.getId(), p.getSlug(), p.getTitle(),
                interpolate ? interpolatePlaceholders(p.getContent()) : p.getContent(),
                p.getSortOrder(), Boolean.TRUE.equals(p.getActive()), p.getUpdatedAt()
        );
    }

    private SupportFaqDto toFaqDto(SupportFaq f, boolean interpolate) {
        return new SupportFaqDto(
                f.getId(), f.getQuestion(), f.getKeywords(),
                interpolate ? interpolatePlaceholders(f.getAnswer()) : f.getAnswer(),
                f.getRelatedProductType(), Boolean.TRUE.equals(f.getShowAsQuickPrompt()),
                f.getSortOrder(), Boolean.TRUE.equals(f.getActive())
        );
    }
}
