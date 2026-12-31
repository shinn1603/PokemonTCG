package com.pokevault.modules.promotion;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.order.OrderItemRepository;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PromotionService {

    private final VoucherRepository voucherRepository;
    private final UserVoucherRepository userVoucherRepository;
    private final VoucherUsageRepository voucherUsageRepository;
    private final FlashSaleRepository flashSaleRepository;
    private final FlashSaleItemRepository flashSaleItemRepository;
    private final ProductVariantRepository variantRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;

    public PromotionService(VoucherRepository voucherRepository,
                            UserVoucherRepository userVoucherRepository,
                            VoucherUsageRepository voucherUsageRepository,
                            FlashSaleRepository flashSaleRepository,
                            FlashSaleItemRepository flashSaleItemRepository,
                            ProductVariantRepository variantRepository,
                            UserRepository userRepository,
                            OrderItemRepository orderItemRepository) {
        this.voucherRepository = voucherRepository;
        this.userVoucherRepository = userVoucherRepository;
        this.voucherUsageRepository = voucherUsageRepository;
        this.flashSaleRepository = flashSaleRepository;
        this.flashSaleItemRepository = flashSaleItemRepository;
        this.variantRepository = variantRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
    }

    public record VoucherResponse(
            Long id, String code, String title, String description,
            String voucherType, String scopeType, String scopeValue,
            BigDecimal discountValue, BigDecimal maxDiscountAmount, BigDecimal minOrderAmount,
            Integer usageLimit, Integer usedCount, Integer perUserLimit,
            LocalDateTime startDate, LocalDateTime endDate, Boolean active,
            boolean usableNow, boolean savedByUser
    ) {}

    public record CreateVoucherRequest(
            @NotBlank String code,
            @NotBlank String title,
            String description,
            @NotBlank String voucherType,
            String scopeType,
            String scopeValue,
            @NotNull @DecimalMin("1") BigDecimal discountValue,
            BigDecimal maxDiscountAmount,
            @NotNull @DecimalMin("0") BigDecimal minOrderAmount,
            @NotNull @Min(1) Integer usageLimit,
            @Min(1) Integer perUserLimit,
            @NotNull LocalDateTime startDate,
            @NotNull LocalDateTime endDate
    ) {}

    public record FlashSaleItemResponse(
            Long id, Long variantId, Long productId, String productSlug, String productName,
            String productImage, String variantSummary, BigDecimal originalPrice,
            BigDecimal salePrice, int discountPercent, Integer totalQuota,
            Integer soldCount, Integer remainingQuota, Integer maxPerUser, Integer availableStock
    ) {}

    public record FlashSaleResponse(
            Long id, String name, String description, LocalDateTime startTime,
            LocalDateTime endTime, Boolean active, String status, List<FlashSaleItemResponse> items
    ) {}

    public record CreateFlashSaleItemReq(
            @NotNull Long variantId,
            @NotNull @DecimalMin("1000") BigDecimal salePrice,
            @NotNull @Min(1) Integer totalQuota,
            @Min(1) Integer maxPerUser
    ) {}

    public record CreateFlashSaleRequest(
            @NotBlank String name,
            String description,
            @NotNull LocalDateTime startTime,
            @NotNull LocalDateTime endTime,
            List<CreateFlashSaleItemReq> items
    ) {}

    public record UpdateFlashSaleRequest(
            @NotBlank String name,
            String description,
            @NotNull LocalDateTime startTime,
            @NotNull LocalDateTime endTime
    ) {}

    public record PricedLineItem(ProductVariant variant, int quantity, BigDecimal effectiveUnitPrice, Long flashSaleItemId) {}

    public record VoucherEvaluation(Voucher voucher, BigDecimal discountAmount) {}

    @Transactional(readOnly = true)
    public List<VoucherResponse> listPublicVouchers(Long currentUserId) {
        Set<Long> savedIds = currentUserId == null ? Set.of() :
                userVoucherRepository.findByUserIdOrderBySavedAtDesc(currentUserId).stream()
                        .map(uv -> uv.getVoucher().getId())
                        .collect(Collectors.toSet());
        return voucherRepository.findAllByOrderByCreatedAtDesc().stream()
                .filter(v -> Boolean.TRUE.equals(v.getActive()))
                .map(v -> toVoucherResponse(v, savedIds.contains(v.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VoucherResponse> listAdminVouchers() {
        return voucherRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(v -> toVoucherResponse(v, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VoucherResponse> listUserSavedVouchers(Long userId) {
        return userVoucherRepository.findByUserIdOrderBySavedAtDesc(userId).stream()
                .map(uv -> toVoucherResponse(uv.getVoucher(), true))
                .toList();
    }

    @Transactional
    public void saveVoucherForUser(Long userId, String code) {
        Voucher v = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy mã voucher: " + code));
        if (!v.isCurrentlyUsable()) {
            throw new BusinessException("Voucher đã hết hạn, hết lượt hoặc tạm ngưng");
        }
        if (userVoucherRepository.existsByUserIdAndVoucherId(userId, v.getId())) {
            return;
        }
        User u = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        UserVoucher uv = new UserVoucher();
        uv.setUser(u);
        uv.setVoucher(v);
        userVoucherRepository.save(uv);
    }

    @Transactional
    public VoucherResponse createVoucher(CreateVoucherRequest req) {
        String code = req.code().trim().toUpperCase();
        if (voucherRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new BusinessException("Mã voucher đã tồn tại: " + code);
        }
        if (req.endDate().isBefore(req.startDate())) {
            throw new BusinessException("Ngày kết thúc phải sau ngày bắt đầu");
        }
        validateVoucherPayload(req);
        Voucher v = new Voucher();
        v.setCode(code);
        v.setTitle(req.title().trim());
        v.setDescription(req.description());
        v.setVoucherType(req.voucherType().toUpperCase());
        v.setScopeType(req.scopeType() != null && !req.scopeType().isBlank() ? req.scopeType().toUpperCase() : "ALL");
        v.setScopeValue(req.scopeValue());
        v.setDiscountValue(req.discountValue());
        v.setMaxDiscountAmount(req.maxDiscountAmount());
        v.setMinOrderAmount(req.minOrderAmount());
        v.setUsageLimit(req.usageLimit());
        v.setPerUserLimit(req.perUserLimit() != null ? req.perUserLimit() : 1);
        v.setStartDate(req.startDate());
        v.setEndDate(req.endDate());
        v.setActive(true);
        return toVoucherResponse(voucherRepository.save(v), false);
    }

    @Transactional
    public VoucherResponse toggleVoucherActive(Long id) {
        Voucher v = voucherRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher"));
        v.setActive(!Boolean.TRUE.equals(v.getActive()));
        return toVoucherResponse(voucherRepository.save(v), false);
    }

    @Transactional
    public VoucherResponse updateVoucher(Long id, CreateVoucherRequest req) {
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher #" + id));
        String code = req.code().trim().toUpperCase();
        if (!v.getCode().equalsIgnoreCase(code) && voucherRepository.findByCodeIgnoreCase(code).isPresent()) {
            throw new BusinessException("Mã voucher đã tồn tại: " + code);
        }
        if (req.endDate().isBefore(req.startDate())) {
            throw new BusinessException("Ngày kết thúc phải sau ngày bắt đầu");
        }
        validateVoucherPayload(req);
        v.setCode(code);
        v.setTitle(req.title().trim());
        v.setDescription(req.description());
        v.setVoucherType(req.voucherType().toUpperCase());
        v.setScopeType(req.scopeType() != null && !req.scopeType().isBlank() ? req.scopeType().toUpperCase() : "ALL");
        v.setScopeValue(req.scopeValue());
        v.setDiscountValue(req.discountValue());
        v.setMaxDiscountAmount(req.maxDiscountAmount());
        v.setMinOrderAmount(req.minOrderAmount());
        v.setUsageLimit(req.usageLimit());
        v.setPerUserLimit(req.perUserLimit() != null ? req.perUserLimit() : 1);
        v.setStartDate(req.startDate());
        v.setEndDate(req.endDate());
        return toVoucherResponse(voucherRepository.save(v), false);
    }

    @Transactional
    public void deleteVoucher(Long id) {
        if (!voucherRepository.existsById(id)) {
            throw new ResourceNotFoundException("Không tìm thấy voucher #" + id);
        }
        if (voucherUsageRepository.existsByVoucherId(id)) {
            throw new BusinessException("Mã giảm giá đã có lịch sử sử dụng trong đơn hàng, không thể xóa cứng. Vui lòng tạm ngưng thay vì xóa.");
        }
        voucherRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public VoucherEvaluation evaluateDiscountVoucher(Long userId, String code, List<PricedLineItem> items) {
        if (code == null || code.isBlank()) return new VoucherEvaluation(null, BigDecimal.ZERO);
        Voucher v = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new BusinessException("Mã voucher không tồn tại: " + code));
        if ("FREE_SHIPPING".equalsIgnoreCase(v.getVoucherType())) {
            throw new BusinessException("Mã " + v.getCode() + " là voucher vận chuyển, vui lòng áp ở mục Freeship");
        }
        validateCommonVoucherRules(v, userId);

        BigDecimal eligibleSubtotal = calculateEligibleSubtotal(v, items);
        if (eligibleSubtotal.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Voucher " + v.getCode() + " không áp dụng cho sản phẩm trong giỏ hàng");
        }
        if (eligibleSubtotal.compareTo(v.getMinOrderAmount()) < 0) {
            throw new BusinessException("Đơn hàng cần tối thiểu " + formatVnd(v.getMinOrderAmount()) + " để dùng mã " + v.getCode());
        }

        BigDecimal discount;
        if ("PERCENTAGE".equalsIgnoreCase(v.getVoucherType())) {
            discount = eligibleSubtotal.multiply(v.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.FLOOR);
            if (v.getMaxDiscountAmount() != null && discount.compareTo(v.getMaxDiscountAmount()) > 0) {
                discount = v.getMaxDiscountAmount();
            }
        } else {
            discount = v.getDiscountValue();
        }
        discount = discount.min(eligibleSubtotal);
        return new VoucherEvaluation(v, discount);
    }

    @Transactional(readOnly = true)
    public VoucherEvaluation evaluateShippingVoucher(Long userId, String code, BigDecimal subtotal, BigDecimal shippingFee) {
        if (code == null || code.isBlank()) return new VoucherEvaluation(null, BigDecimal.ZERO);
        Voucher v = voucherRepository.findByCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new BusinessException("Mã freeship không tồn tại: " + code));
        if (!"FREE_SHIPPING".equalsIgnoreCase(v.getVoucherType())) {
            throw new BusinessException("Mã " + v.getCode() + " không phải voucher miễn phí vận chuyển");
        }
        validateCommonVoucherRules(v, userId);
        if (subtotal.compareTo(v.getMinOrderAmount()) < 0) {
            throw new BusinessException("Đơn hàng cần tối thiểu " + formatVnd(v.getMinOrderAmount()) + " để áp mã freeship " + v.getCode());
        }
        if (shippingFee == null || shippingFee.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Đơn hàng đã được miễn phí vận chuyển, không cần áp mã " + v.getCode());
        }
        BigDecimal discount = v.getDiscountValue().min(shippingFee);
        return new VoucherEvaluation(v, discount);
    }

    @Transactional
    public void consumeVoucher(Voucher voucher, Long userId, Long orderId, BigDecimal discountAmount) {
        if (voucher == null) return;
        Voucher managed = voucherRepository.findById(voucher.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher"));
        if (managed.getUsedCount() >= managed.getUsageLimit()) {
            throw new BusinessException("Mã voucher " + managed.getCode() + " đã hết lượt sử dụng");
        }
        managed.setUsedCount(managed.getUsedCount() + 1);
        voucherRepository.save(managed);

        VoucherUsage usage = new VoucherUsage();
        usage.setVoucher(managed);
        usage.setUserId(userId);
        usage.setOrderId(orderId);
        usage.setDiscountAmount(discountAmount);
        usage.setStatus("USED");
        voucherUsageRepository.save(usage);
    }

    @Transactional
    public void refundVouchersForOrder(Long orderId) {
        List<VoucherUsage> usages = voucherUsageRepository.findByOrderIdAndStatus(orderId, "USED");
        for (VoucherUsage usage : usages) {
            usage.setStatus("REFUNDED");
            voucherUsageRepository.save(usage);
            Voucher v = usage.getVoucher();
            v.setUsedCount(Math.max(0, v.getUsedCount() - 1));
            voucherRepository.save(v);
        }
    }

    // ================= FLASH SALES =================

    @Transactional(readOnly = true)
    public Optional<FlashSaleItem> findActiveFlashSaleForVariant(Long variantId) {
        return flashSaleItemRepository.findActiveByVariantId(variantId, LocalDateTime.now());
    }

    @Transactional(readOnly = true)
    public List<FlashSaleResponse> listFlashSales() {
        LocalDateTime now = LocalDateTime.now();
        return flashSaleRepository.findAllByOrderByStartTimeDesc().stream()
                .filter(fs -> Boolean.TRUE.equals(fs.getActive()) && fs.getEndTime() != null && !fs.getEndTime().isBefore(now))
                .map(this::toFlashSaleResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FlashSaleResponse> listAdminFlashSales() {
        return flashSaleRepository.findAllByOrderByStartTimeDesc().stream()
                .map(this::toFlashSaleResponse)
                .toList();
    }

    @Transactional
    public FlashSaleResponse toggleFlashSaleActive(Long id) {
        FlashSale fs = flashSaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đợt Flash Sale #" + id));
        fs.setActive(!Boolean.TRUE.equals(fs.getActive()));
        return toFlashSaleResponse(flashSaleRepository.save(fs));
    }

    @Transactional
    public Map<String, Object> deleteOrDeactivateFlashSale(Long id) {
        FlashSale fs = flashSaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đợt Flash Sale #" + id));
        List<Long> itemIds = fs.getItems().stream().map(FlashSaleItem::getId).toList();
        if (!itemIds.isEmpty() && orderItemRepository.existsByFlashSaleItemIdIn(itemIds)) {
            fs.setActive(false);
            flashSaleRepository.save(fs);
            return Map.of("softDeleted", true, "message", "Đợt Flash Sale đã phát sinh đơn hàng, đã chuyển sang Tạm ngưng");
        }
        flashSaleRepository.delete(fs);
        return Map.of("softDeleted", false, "message", "Đã xóa đợt Flash Sale");
    }

    @Transactional
    public FlashSaleResponse updateFlashSale(Long id, UpdateFlashSaleRequest req) {
        if (req.endTime().isBefore(req.startTime())) {
            throw new BusinessException("Thời gian kết thúc Flash Sale phải sau thời gian bắt đầu");
        }
        FlashSale fs = flashSaleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đợt Flash Sale #" + id));
        fs.setName(req.name().trim());
        fs.setDescription(req.description());
        fs.setStartTime(req.startTime());
        fs.setEndTime(req.endTime());
        return toFlashSaleResponse(flashSaleRepository.save(fs));
    }

    @Transactional
    public FlashSaleResponse createFlashSale(CreateFlashSaleRequest req) {
        if (req.endTime().isBefore(req.startTime())) {
            throw new BusinessException("Thời gian kết thúc Flash Sale phải sau thời gian bắt đầu");
        }
        FlashSale fs = new FlashSale();
        fs.setName(req.name().trim());
        fs.setDescription(req.description());
        fs.setStartTime(req.startTime());
        fs.setEndTime(req.endTime());
        fs.setActive(true);
        if (req.items() != null) {
            for (CreateFlashSaleItemReq itemReq : req.items()) {
                ProductVariant variant = variantRepository.findById(itemReq.variantId())
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy SKU #" + itemReq.variantId()));
                if (itemReq.salePrice().compareTo(variant.getPrice()) >= 0) {
                    throw new BusinessException("Giá Flash Sale của SKU " + variant.getSku() + " phải thấp hơn giá bán gốc (" + formatVnd(variant.getPrice()) + ")");
                }
                int maxPerUser = itemReq.maxPerUser() != null ? itemReq.maxPerUser() : 1;
                if (maxPerUser > itemReq.totalQuota()) {
                    throw new BusinessException("Giới hạn mỗi khách không được lớn hơn tổng số suất Flash Sale");
                }
                FlashSaleItem item = new FlashSaleItem();
                item.setFlashSale(fs);
                item.setVariant(variant);
                item.setSalePrice(itemReq.salePrice());
                item.setTotalQuota(itemReq.totalQuota());
                item.setMaxPerUser(maxPerUser);
                fs.getItems().add(item);
            }
        }
        return toFlashSaleResponse(flashSaleRepository.save(fs));
    }

    @Transactional
    public void consumeFlashSaleQuota(Long flashSaleItemId, int qty, long alreadyBoughtByUser) {
        FlashSaleItem item = flashSaleItemRepository.findById(flashSaleItemId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy deal Flash Sale"));
        if (!"ACTIVE".equals(item.getFlashSale().getStatusLabel())) {
            throw new BusinessException("Chương trình Flash Sale đã kết thúc hoặc chưa bắt đầu");
        }
        if (alreadyBoughtByUser + qty > item.getMaxPerUser()) {
            throw new BusinessException("Mỗi tài khoản chỉ được mua tối đa " + item.getMaxPerUser() + " suất Flash Sale cho sản phẩm này");
        }
        if (item.getSoldCount() + qty > item.getTotalQuota()) {
            throw new BusinessException("Số suất Flash Sale không đủ (còn lại: " + item.getRemainingQuota() + ")");
        }
        item.setSoldCount(item.getSoldCount() + qty);
        flashSaleItemRepository.saveAndFlush(item);
    }

    @Transactional
    public void restoreFlashSaleQuota(Long flashSaleItemId, int qty) {
        if (flashSaleItemId == null) return;
        flashSaleItemRepository.findById(flashSaleItemId).ifPresent(item -> {
            item.setSoldCount(Math.max(0, item.getSoldCount() - qty));
            flashSaleItemRepository.saveAndFlush(item);
        });
    }

    private void validateVoucherPayload(CreateVoucherRequest req) {
        String type = req.voucherType().trim().toUpperCase();
        if (!List.of("FIXED_AMOUNT", "PERCENTAGE", "FREE_SHIPPING").contains(type)) {
            throw new BusinessException("Loại voucher không hợp lệ: " + type);
        }
        if ("PERCENTAGE".equals(type) && req.discountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new BusinessException("Voucher giảm theo phần trăm không được vượt quá 100%");
        }
        int perUser = req.perUserLimit() != null ? req.perUserLimit() : 1;
        if (perUser > req.usageLimit()) {
            throw new BusinessException("Số lượt tối đa mỗi khách không được lớn hơn tổng số lượt phát hành");
        }
        String scope = req.scopeType() != null && !req.scopeType().isBlank() ? req.scopeType().trim().toUpperCase() : "ALL";
        if (("PRODUCT_TYPE".equals(scope) || "SET".equals(scope)) && (req.scopeValue() == null || req.scopeValue().isBlank())) {
            throw new BusinessException("Vui lòng nhập giá trị phạm vi áp dụng cho loại " + scope);
        }
    }

    private void validateCommonVoucherRules(Voucher v, Long userId) {
        LocalDateTime now = LocalDateTime.now();
        if (!Boolean.TRUE.equals(v.getActive())) {
            throw new BusinessException("Voucher " + v.getCode() + " hiện đang tạm ngưng");
        }
        if (now.isBefore(v.getStartDate())) {
            throw new BusinessException("Voucher " + v.getCode() + " chưa đến thời gian áp dụng");
        }
        if (now.isAfter(v.getEndDate())) {
            throw new BusinessException("Voucher " + v.getCode() + " đã hết hạn");
        }
        if (v.getUsedCount() >= v.getUsageLimit()) {
            throw new BusinessException("Voucher " + v.getCode() + " đã hết lượt sử dụng");
        }
        long userUsed = voucherUsageRepository.countByVoucherIdAndUserIdAndStatus(v.getId(), userId, "USED");
        if (userUsed >= v.getPerUserLimit()) {
            throw new BusinessException("Bạn đã sử dụng hết lượt cho phép của mã " + v.getCode());
        }
    }

    private BigDecimal calculateEligibleSubtotal(Voucher v, List<PricedLineItem> items) {
        BigDecimal total = BigDecimal.ZERO;
        for (PricedLineItem item : items) {
            Product p = item.variant().getProduct();
            boolean eligible = switch (v.getScopeType().toUpperCase()) {
                case "PRODUCT_TYPE" -> v.getScopeValue() != null && p.getProductType().name().equalsIgnoreCase(v.getScopeValue());
                case "SET" -> v.getScopeValue() != null && p.getTcgSet() != null && p.getTcgSet().getCode().equalsIgnoreCase(v.getScopeValue());
                default -> true;
            };
            if (eligible) {
                total = total.add(item.effectiveUnitPrice().multiply(BigDecimal.valueOf(item.quantity())));
            }
        }
        return total;
    }

    private VoucherResponse toVoucherResponse(Voucher v, boolean saved) {
        return new VoucherResponse(
                v.getId(), v.getCode(), v.getTitle(), v.getDescription(),
                v.getVoucherType(), v.getScopeType(), v.getScopeValue(),
                v.getDiscountValue(), v.getMaxDiscountAmount(), v.getMinOrderAmount(),
                v.getUsageLimit(), v.getUsedCount(), v.getPerUserLimit(),
                v.getStartDate(), v.getEndDate(), v.getActive(),
                v.isCurrentlyUsable(), saved
        );
    }

    private FlashSaleResponse toFlashSaleResponse(FlashSale fs) {
        List<FlashSaleItemResponse> items = fs.getItems().stream().map(i -> {
            ProductVariant v = i.getVariant();
            Product p = v.getProduct();
            BigDecimal base = v.getPrice();
            int discountPct = base.compareTo(BigDecimal.ZERO) > 0
                    ? base.subtract(i.getSalePrice()).multiply(BigDecimal.valueOf(100)).divide(base, 0, RoundingMode.HALF_UP).intValue()
                    : 0;
            return new FlashSaleItemResponse(
                    i.getId(), v.getId(), p.getId(), p.getSlug(), p.getName(),
                    p.getBaseImageUrl(), v.buildSummaryLabel(), base, i.getSalePrice(),
                    Math.max(discountPct, 0), i.getTotalQuota(), i.getSoldCount(),
                    i.getRemainingQuota(), i.getMaxPerUser(), v.getAvailableStock()
            );
        }).toList();
        return new FlashSaleResponse(fs.getId(), fs.getName(), fs.getDescription(),
                fs.getStartTime(), fs.getEndTime(), fs.getActive(), fs.getStatusLabel(), items);
    }

    private String formatVnd(BigDecimal amount) {
        if (amount == null) return "0₫";
        return String.format(java.util.Locale.forLanguageTag("vi-VN"), "%,d₫", amount.longValue());
    }
}
