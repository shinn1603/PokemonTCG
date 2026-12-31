package com.pokevault;

import com.pokevault.common.BusinessException;
import com.pokevault.common.PageResponse;
import com.pokevault.modules.aftersales.AftersalesService;
import com.pokevault.modules.auth.AuthDtos;
import com.pokevault.modules.auth.AuthService;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.cart.CartService;
import com.pokevault.modules.catalog.CatalogDtos;
import com.pokevault.modules.catalog.CatalogService;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.catalog.ProductType;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.inventory.InventoryLog;
import com.pokevault.modules.inventory.InventoryLogRepository;
import com.pokevault.modules.loyalty.LoyaltyService;
import com.pokevault.modules.notification.EmailLog;
import com.pokevault.modules.notification.EmailLogRepository;
import com.pokevault.modules.notification.OtpService;
import com.pokevault.modules.order.Order;
import com.pokevault.modules.order.OrderDtos;
import com.pokevault.modules.order.OrderRepository;
import com.pokevault.modules.order.OrderService;
import com.pokevault.modules.order.OrderStatus;
import com.pokevault.modules.promotion.PromotionService;
import com.pokevault.modules.promotion.Voucher;
import com.pokevault.modules.promotion.VoucherRepository;
import com.pokevault.modules.storefront.StorefrontConfigService;
import com.pokevault.modules.support.SupportService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class BusinessRulesIntegrationTest {

    @Autowired private AuthService authService;
    @Autowired private UserRepository userRepository;
    @Autowired private ProductVariantRepository variantRepository;
    @Autowired private OrderService orderService;
    @Autowired private OrderRepository orderRepository;
    @Autowired private VoucherRepository voucherRepository;
    @Autowired private LoyaltyService loyaltyService;
    @Autowired private AftersalesService aftersalesService;
    @Autowired private CatalogService catalogService;
    @Autowired private ProductRepository productRepository;
    @Autowired private InventoryLogRepository inventoryLogRepository;
    @Autowired private PromotionService promotionService;
    @Autowired private CartService cartService;
    @Autowired private OtpService otpService;
    @Autowired private EmailLogRepository emailLogRepository;
    @Autowired private StorefrontConfigService storefrontConfigService;
    @Autowired private SupportService supportService;

    @Test
    void testOversellProtectionOnRarePsa10Slab() {
        User u1 = registerFreshCustomer("buyer1");
        User u2 = registerFreshCustomer("buyer2");

        ProductVariant slab = variantRepository.findBySku("SLAB-MOONBREON-PSA10").orElseThrow();
        assertEquals(1, slab.getAvailableStock());

        OrderDtos.PlaceOrderRequest req = directOrderReq(slab.getId(), 1, "VIETQR", null, null, 0L);
        OrderDtos.OrderResponse firstOrder = orderService.placeOrder(u1.getId(), req);
        assertEquals(OrderStatus.PENDING_PAYMENT, firstOrder.status());

        // Second customer tries to buy the same 1-of-1 slab while reserved -> must fail!
        assertThrows(BusinessException.class, () -> orderService.placeOrder(u2.getId(), req));

        ProductVariant after = variantRepository.findById(slab.getId()).orElseThrow();
        assertEquals(0, after.getAvailableStock());
        assertEquals(1, after.getReservedStock());

        // Cancel first order -> stock automatically released back to 1
        orderService.cancelOrderByCustomer(u1.getId(), firstOrder.id(), "Đổi ý");
        ProductVariant released = variantRepository.findById(slab.getId()).orElseThrow();
        assertEquals(1, released.getAvailableStock());
        assertEquals(0, released.getReservedStock());
    }

    @Test
    void testCodLimitAndPreorderRule() {
        User u = registerFreshCustomer("codtest");
        ProductVariant highValueCard = variantRepository.findBySku("SV151-199-EN-NM").orElseThrow(); // 4.250.000đ > 3.000.000đ
        OrderDtos.PlaceOrderRequest codHighReq = directOrderReq(highValueCard.getId(), 1, "COD", null, null, 0L);
        BusinessException ex1 = assertThrows(BusinessException.class, () -> orderService.placeOrder(u.getId(), codHighReq));
        assertTrue(ex1.getMessage().contains("COD"));

        ProductVariant preorderEtb = variantRepository.findBySku("PRE-SV8PT5-ETB-EN").orElseThrow(); // 1.850.000đ Pre-order
        OrderDtos.PlaceOrderRequest codPreReq = directOrderReq(preorderEtb.getId(), 1, "COD", null, null, 0L);
        BusinessException ex2 = assertThrows(BusinessException.class, () -> orderService.placeOrder(u.getId(), codPreReq));
        assertTrue(ex2.getMessage().contains("Pre-order"));
    }

    @Test
    void testVoucherAndPointRollbackOnCancelAndAutoExpire() {
        User u = registerFreshCustomer("rollback");
        loyaltyService.creditPoints(u.getId(), 20_000L, "ADMIN_ADJUST", "TEST", "T1", "Seed points");

        ProductVariant etb = variantRepository.findBySku("SEAL-151-ETB-EN").orElseThrow(); // 2.150.000đ
        int initialStock = etb.getAvailableStock();
        Voucher voucherBefore = voucherRepository.findByCodeIgnoreCase("POKE100K").orElseThrow();
        int initialUsed = voucherBefore.getUsedCount();

        OrderDtos.PlaceOrderRequest req = directOrderReq(etb.getId(), 1, "VIETQR", "POKE100K", "FREESHIP35", 10_000L);
        OrderDtos.OrderResponse placed = orderService.placeOrder(u.getId(), req);

        assertEquals(10_000L, loyaltyService.getBalance(u.getId()));
        assertEquals(initialUsed + 1, voucherRepository.findByCodeIgnoreCase("POKE100K").orElseThrow().getUsedCount());

        // Simulate payment expiration > 15 minutes
        Order entity = orderRepository.findById(placed.id()).orElseThrow();
        entity.setPaymentExpiresAt(LocalDateTime.now().minusMinutes(1));
        orderRepository.saveAndFlush(entity);

        orderService.expireUnpaidOrders();

        Order expired = orderRepository.findById(placed.id()).orElseThrow();
        assertEquals(OrderStatus.CANCELLED, expired.getStatus());
        assertEquals(20_000L, loyaltyService.getBalance(u.getId()));
        assertEquals(initialUsed, voucherRepository.findByCodeIgnoreCase("POKE100K").orElseThrow().getUsedCount());
        assertEquals(initialStock, variantRepository.findById(etb.getId()).orElseThrow().getAvailableStock());
    }

    @Test
    void testWebhookIdempotencyAndFullAftersalesFlow() {
        User u = registerFreshCustomer("aftersales");
        ProductVariant binder = variantRepository.findBySku("ACC-VAULTX-9P-BLK").orElseThrow(); // 690.000đ

        OrderDtos.OrderResponse placed = orderService.placeOrder(u.getId(),
                directOrderReq(binder.getId(), 1, "VIETQR", null, null, 0L));

        // Webhook called twice with same idempotency key
        String idemKey = "IDEM-" + placed.orderCode();
        OrderDtos.PaymentWebhookRequest hook = new OrderDtos.PaymentWebhookRequest(
                placed.orderCode(), "BANK-TX-999", idemKey, placed.grandTotal(), true, "{}"
        );
        OrderDtos.OrderResponse paid1 = orderService.handlePaymentWebhook("VIETQR", hook);
        OrderDtos.OrderResponse paid2 = orderService.handlePaymentWebhook("VIETQR", hook);
        assertEquals(OrderStatus.CONFIRMED, paid1.status());
        assertEquals(OrderStatus.CONFIRMED, paid2.status());
        assertEquals("PAID", paid2.paymentStatus());

        // Cannot submit return before DELIVERED
        assertThrows(BusinessException.class, () -> aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(placed.id(), "DAMAGED_IN_TRANSIT", "Bị móp",
                        List.of("https://example.com/unbox.mp4"), "POKE_POINT", null, null, null)));

        // Pack (requires TCG 4-layer checklist) -> Ship -> Deliver
        orderService.packOrder(placed.id(), new OrderDtos.PackingChecklistRequest(true, true, true, true, true, "https://example.com/pack.jpg", "OK"), "warehouse@pokevault.vn");
        orderService.shipOrder(placed.id(), new OrderDtos.ShipOrderRequest("GHN", "GHN998877", null), "warehouse@pokevault.vn");
        orderService.markDelivered(placed.id(), "warehouse@pokevault.vn");

        // Verified purchase review earns 300 + 300 (image) = 600 PokéPoints
        Long orderItemId = placed.items().get(0).id();
        AftersalesService.ReviewResponse review = aftersalesService.submitReview(u.getId(),
                new AftersalesService.CreateReviewRequest(orderItemId, 5, "Đóng gói 4 lớp cực kỳ chắc chắn, hộp đẹp không móp!",
                        List.of("https://example.com/review1.jpg"), null));
        assertEquals(600L, review.pointsAwarded());
        assertEquals(600L, loyaltyService.getBalance(u.getId()));

        // Submit return request -> duplicate request must be rejected -> refund to PokéPoint
        AftersalesService.ReturnRequestResponse rr = aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(placed.id(), "DAMAGED_IN_TRANSIT", "Góc hộp bị cấn nhẹ khi vận chuyển",
                        List.of("https://example.com/unbox.mp4"), "POKE_POINT", null, null, null));
        assertEquals("PENDING", rr.status());

        assertThrows(BusinessException.class, () -> aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(placed.id(), "DAMAGED_IN_TRANSIT", "Gửi lại",
                        List.of("https://example.com/unbox.mp4"), "POKE_POINT", null, null, null)));

        AftersalesService.ReturnRequestResponse refunded = aftersalesService.processReturnRequest(rr.id(),
                new AftersalesService.ProcessReturnRequest("REFUND", "Đã xác nhận video unbox, hoàn PokéPoint", null, true),
                "cskh@pokevault.vn");
        assertEquals("REFUNDED", refunded.status());
        assertEquals(600L + placed.grandTotal().longValue(), loyaltyService.getBalance(u.getId()));
    }

    @Test
    void testFlashSaleMaxPerUserEnforced() {
        User u = registerFreshCustomer("flash");
        ProductVariant zapdos = variantRepository.findBySku("SV151-202-EN-NM").orElseThrow(); // Flash Sale maxPerUser = 1
        // 1. Cart must block adding 2 directly AND block incrementing from 1 to 2
        assertThrows(BusinessException.class, () -> cartService.addItem(u.getId(), new CartService.AddCartItemRequest(zapdos.getId(), 2)));
        CartService.CartResponse added = cartService.addItem(u.getId(), new CartService.AddCartItemRequest(zapdos.getId(), 1));
        Long itemId = added.items().get(0).id();
        assertEquals(1, added.items().get(0).maxAllowedQty());
        assertThrows(BusinessException.class, () -> cartService.updateItem(u.getId(), itemId, new CartService.UpdateCartItemRequest(2)));
        // 2. Preview checkout & placeOrder must also block buying 2 in 1 order
        assertThrows(BusinessException.class, () -> orderService.previewCheckout(u.getId(),
                new OrderDtos.CheckoutPreviewRequest(
                        List.of(new OrderDtos.DirectItemInput(zapdos.getId(), 2)),
                        "TP. Hồ Chí Minh", "STANDARD", null, null, 0L)));
        assertThrows(BusinessException.class, () -> orderService.placeOrder(u.getId(),
                directOrderReq(zapdos.getId(), 2, "VIETQR", null, null, 0L)));
    }

    @Test
    void testGlobalPriceSortingAcrossPages() {
        PageResponse<CatalogDtos.ProductSummaryResponse> asc0 = catalogService.searchProducts(
                null, null, null, null, null, null, null, null, null, null, null, null, "price_asc", 0, 8);
        PageResponse<CatalogDtos.ProductSummaryResponse> asc1 = catalogService.searchProducts(
                null, null, null, null, null, null, null, null, null, null, null, null, "price_asc", 1, 8);
        assertFalse(asc0.items().isEmpty());
        assertFalse(asc1.items().isEmpty());
        for (int i = 1; i < asc0.items().size(); i++) {
            assertTrue(asc0.items().get(i - 1).minPrice().compareTo(asc0.items().get(i).minPrice()) <= 0);
        }
        assertTrue(asc0.items().get(asc0.items().size() - 1).minPrice().compareTo(asc1.items().get(0).minPrice()) <= 0);

        PageResponse<CatalogDtos.ProductSummaryResponse> desc0 = catalogService.searchProducts(
                null, null, null, null, null, null, null, null, null, null, null, null, "price_desc", 0, 8);
        PageResponse<CatalogDtos.ProductSummaryResponse> desc1 = catalogService.searchProducts(
                null, null, null, null, null, null, null, null, null, null, null, null, "price_desc", 1, 8);
        for (int i = 1; i < desc0.items().size(); i++) {
            assertTrue(desc0.items().get(i - 1).minPrice().compareTo(desc0.items().get(i).minPrice()) >= 0);
        }
        assertTrue(desc0.items().get(desc0.items().size() - 1).minPrice().compareTo(desc1.items().get(0).minPrice()) >= 0);
    }

    @Test
    void testAdminCancelPaidOrderRefundsWalletAndSoldCount() {
        User u = registerFreshCustomer("cancelpaid");
        loyaltyService.creditPoints(u.getId(), 10_000L, "ADMIN_ADJUST", "TEST", "CP1", "Seed points");

        ProductVariant etb = variantRepository.findBySku("SEAL-151-ETB-EN").orElseThrow();
        Product productBefore = productRepository.findById(etb.getProduct().getId()).orElseThrow();
        int soldBefore = productBefore.getSoldCount();

        OrderDtos.OrderResponse placed = orderService.placeOrder(u.getId(),
                directOrderReq(etb.getId(), 1, "VIETQR", null, null, 10_000L));
        assertEquals(0L, loyaltyService.getBalance(u.getId()));

        OrderDtos.PaymentWebhookRequest hook = new OrderDtos.PaymentWebhookRequest(
                placed.orderCode(), "PAY-CANCEL-001", "IDEM-CANCEL-" + placed.orderCode(), placed.grandTotal(), true, "{}"
        );
        orderService.handlePaymentWebhook("VIETQR", hook);
        assertEquals(soldBefore + 1, productRepository.findById(productBefore.getId()).orElseThrow().getSoldCount());

        OrderDtos.OrderResponse cancelled = orderService.adminCancelOrder(placed.id(), "Hết hàng lỗi in", "admin@pokevault.vn");
        assertEquals(OrderStatus.CANCELLED, cancelled.status());
        assertEquals("REFUNDED", cancelled.paymentStatus());
        assertEquals(soldBefore, productRepository.findById(productBefore.getId()).orElseThrow().getSoldCount());
        assertEquals(10_000L + placed.grandTotal().longValue(), loyaltyService.getBalance(u.getId()));
    }

    @Test
    void testReturnRejectedCanCompleteAndEarnPoints() {
        User u = registerFreshCustomer("retreject");
        ProductVariant binder = variantRepository.findBySku("ACC-VAULTX-9P-BLK").orElseThrow();
        OrderDtos.OrderResponse placed = orderService.placeOrder(u.getId(),
                directOrderReq(binder.getId(), 1, "VIETQR", null, null, 0L));
        orderService.handlePaymentWebhook("VIETQR", new OrderDtos.PaymentWebhookRequest(
                placed.orderCode(), "PAY-RR-001", "IDEM-RR-" + placed.orderCode(), placed.grandTotal(), true, "{}"
        ));
        orderService.packOrder(placed.id(), new OrderDtos.PackingChecklistRequest(true, true, true, true, true, "https://example.com/p.jpg", "OK"), "warehouse@pokevault.vn");
        orderService.shipOrder(placed.id(), new OrderDtos.ShipOrderRequest("GHN", "GHN111222", null), "warehouse@pokevault.vn");
        orderService.markDelivered(placed.id(), "warehouse@pokevault.vn");

        AftersalesService.ReturnRequestResponse rr = aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(placed.id(), "DAMAGED_IN_TRANSIT", "Góc hộp bị móp",
                        List.of("https://example.com/v.mp4"), "POKE_POINT", null, null, null));
        AftersalesService.ReturnRequestResponse rejected = aftersalesService.processReturnRequest(rr.id(),
                new AftersalesService.ProcessReturnRequest("REJECT", "Video thiếu đoạn mở niêm phong", null, false), "cskh@pokevault.vn");
        assertEquals("REJECTED", rejected.status());

        OrderDtos.OrderResponse completed = orderService.completeOrder(placed.id(), u.getId(), u.getEmail());
        assertEquals(OrderStatus.COMPLETED, completed.status());
        assertTrue(loyaltyService.getBalance(u.getId()) > 0L);
    }

    @Test
    void testManualVariantStockUpdateLogsAuditTrail() {
        ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-BLK").orElseThrow();
        int oldStock = sleeves.getAvailableStock();
        int newStock = oldStock + 7;

        catalogService.updateVariant(sleeves.getId(),
                new CatalogDtos.UpdateVariantStockPriceRequest(null, null, newStock, null, "Nhập lô hàng mới"),
                "admin@pokevault.vn");

        List<InventoryLog> logs = inventoryLogRepository.findTop50ByVariantIdOrderByCreatedAtDesc(sleeves.getId());
        assertFalse(logs.isEmpty());
        InventoryLog latest = logs.get(0);
        assertEquals(7, latest.getQuantityDelta());
        assertEquals("RESTOCK", latest.getChangeType());
        assertEquals("admin@pokevault.vn", latest.getCreatedBy());
        assertEquals("Nhập lô hàng mới", latest.getNote());

        assertThrows(BusinessException.class, () -> catalogService.updateVariant(sleeves.getId(),
                new CatalogDtos.UpdateVariantStockPriceRequest(BigDecimal.ZERO, null, null, null, null),
                "admin@pokevault.vn"));
        assertThrows(BusinessException.class, () -> catalogService.updateVariant(sleeves.getId(),
                new CatalogDtos.UpdateVariantStockPriceRequest(null, null, -5, null, null),
                "admin@pokevault.vn"));
    }

    @Test
    void testPaymentSimulateAccessDeniedForOtherCustomer() {
        User owner = registerFreshCustomer("payowner");
        User stranger = registerFreshCustomer("payother");
        ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-CLR").orElseThrow();
        OrderDtos.OrderResponse placed = orderService.placeOrder(owner.getId(),
                directOrderReq(sleeves.getId(), 1, "VIETQR", null, null, 0L));

        assertThrows(BusinessException.class, () ->
                orderService.verifyPaymentSimulateAccess(placed.orderCode(), stranger.getId(), false));
        assertDoesNotThrow(() ->
                orderService.verifyPaymentSimulateAccess(placed.orderCode(), owner.getId(), false));
        assertDoesNotThrow(() ->
                orderService.verifyPaymentSimulateAccess(placed.orderCode(), stranger.getId(), true));
    }

    @Test
    void testAdminSoftVsHardDeleteForProductAndVoucherAndReviewModeration() {
        // 1. Fresh unused product -> hard deleted
        CatalogDtos.ProductDetailResponse fresh = catalogService.createProduct(new CatalogDtos.UpsertProductRequest(
                "Test Unused Card", null, ProductType.SINGLE, null, "Short", "Desc", "https://example.com/x.png",
                false, false, null, null, null,
                List.of(new CatalogDtos.VariantRequest("UNUSED-SKU-999", "EN", "HOLO", "NM", null, null, null,
                        BigDecimal.valueOf(50000), BigDecimal.valueOf(50000), 0, 3)),
                null
        ));
        Map<String, Object> hardRes = catalogService.deleteOrDeactivateProduct(fresh.id());
        assertEquals(false, hardRes.get("softDeleted"));
        assertFalse(productRepository.existsById(fresh.id()));

        // 2. Product with existing order/inventory logs -> soft deleted (active = false)
        User orderOwner = registerFreshCustomer("softprod");
        ProductVariant existingVar = variantRepository.findBySku("ACC-UP-TOPLOADER-25").orElseThrow();
        orderService.placeOrder(orderOwner.getId(), directOrderReq(existingVar.getId(), 1, "VIETQR", null, null, 0L));
        Long prodId = existingVar.getProduct().getId();
        Map<String, Object> softRes = catalogService.deleteOrDeactivateProduct(prodId);
        assertEquals(true, softRes.get("softDeleted"));
        Product afterSoft = productRepository.findById(prodId).orElseThrow();
        assertEquals(false, afterSoft.getActive());
        afterSoft.setActive(true);
        productRepository.save(afterSoft);

        // 3. Unused voucher -> hard deleted; used voucher -> blocked
        LocalDateTime now = LocalDateTime.now();
        PromotionService.VoucherResponse tempV = promotionService.createVoucher(new PromotionService.CreateVoucherRequest(
                "TEMPDELETE1", "Temp Voucher", "Desc", "FIXED_AMOUNT", "ALL", null,
                BigDecimal.valueOf(10000), null, BigDecimal.valueOf(50000), 10, 1,
                now.minusDays(1), now.plusDays(10)
        ));
        assertDoesNotThrow(() -> promotionService.deleteVoucher(tempV.id()));
        assertTrue(voucherRepository.findByCodeIgnoreCase("TEMPDELETE1").isEmpty());

        User u = registerFreshCustomer("vouchdel");
        ProductVariant etb = variantRepository.findBySku("SEAL-151-ETB-EN").orElseThrow();
        PromotionService.VoucherResponse usedV = promotionService.createVoucher(new PromotionService.CreateVoucherRequest(
                "USEDDELETE1", "Used Voucher", "Desc", "FIXED_AMOUNT", "ALL", null,
                BigDecimal.valueOf(20000), null, BigDecimal.valueOf(100000), 10, 1,
                now.minusDays(1), now.plusDays(10)
        ));
        orderService.placeOrder(u.getId(), directOrderReq(etb.getId(), 1, "VIETQR", "USEDDELETE1", null, 0L));
        assertThrows(BusinessException.class, () -> promotionService.deleteVoucher(usedV.id()));

        // 4. Review moderation recalculates product ratingAvg
        User revUser = registerFreshCustomer("revmod");
        ProductVariant binder = variantRepository.findBySku("ACC-VAULTX-9P-BLK").orElseThrow();
        OrderDtos.OrderResponse ord = orderService.placeOrder(revUser.getId(), directOrderReq(binder.getId(), 1, "VIETQR", null, null, 0L));
        orderService.handlePaymentWebhook("VIETQR", new OrderDtos.PaymentWebhookRequest(
                ord.orderCode(), "PAY-REVMOD", "IDEM-REVMOD-" + ord.orderCode(), ord.grandTotal(), true, "{}"
        ));
        orderService.packOrder(ord.id(), new OrderDtos.PackingChecklistRequest(true, true, true, true, true, null, "OK"), "warehouse@pokevault.vn");
        orderService.shipOrder(ord.id(), new OrderDtos.ShipOrderRequest("GHN", "GHNREV1", null), "warehouse@pokevault.vn");
        orderService.markDelivered(ord.id(), "warehouse@pokevault.vn");
        AftersalesService.ReviewResponse rev = aftersalesService.submitReview(revUser.getId(),
                new AftersalesService.CreateReviewRequest(ord.items().get(0).id(), 1, "Đánh giá thử nghiệm để kiểm tra ẩn!", null, null));
        AftersalesService.AdminReviewResponse hidden = aftersalesService.moderateReview(rev.id(), "HIDDEN");
        assertEquals("HIDDEN", hidden.status());
        assertEquals(0, productRepository.findById(binder.getProduct().getId()).orElseThrow().getReviewCount());
    }

    @Test
    void testPartialDirectCheckoutRemovesOnlyPurchasedCartItemsAndAddressDefaultPromotion() {
        User u = registerFreshCustomer("p2flow");

        // 1. Add 2 variants to cart, checkout only the first via directItems -> second remains in cart
        ProductVariant item1 = variantRepository.findBySku("ACC-DS-MATTE-BLK").orElseThrow();
        ProductVariant item2 = variantRepository.findBySku("ACC-DS-MATTE-CLR").orElseThrow();
        cartService.addItem(u.getId(), new CartService.AddCartItemRequest(item1.getId(), 1));
        cartService.addItem(u.getId(), new CartService.AddCartItemRequest(item2.getId(), 2));
        assertEquals(2, cartService.getCart(u.getId()).items().size());

        orderService.placeOrder(u.getId(), directOrderReq(item1.getId(), 1, "VIETQR", null, null, 0L));
        CartService.CartResponse remainingCart = cartService.getCart(u.getId());
        assertEquals(1, remainingCart.items().size());
        assertEquals(item2.getId(), remainingCart.items().get(0).variantId());

        // 2. Delete default address -> remaining address automatically promoted to default
        AuthDtos.AddressResponse a1 = authService.createAddress(u.getId(),
                new AuthDtos.AddressRequest("User A", "0909111222", "TP. Hồ Chí Minh", "Quận 1", "Bến Nghé", "12 Lê Lợi", true));
        AuthDtos.AddressResponse a2 = authService.createAddress(u.getId(),
                new AuthDtos.AddressRequest("User B", "0909333444", "Hà Nội", "Cầu Giấy", "Dịch Vọng", "45 Xuân Thủy", false));
        assertTrue(Boolean.TRUE.equals(a1.isDefault()));
        assertFalse(Boolean.TRUE.equals(a2.isDefault()));

        authService.deleteAddress(u.getId(), a1.id());
        List<AuthDtos.AddressResponse> afterDelete = authService.listAddresses(u.getId());
        assertEquals(1, afterDelete.size());
        assertEquals(a2.id(), afterDelete.get(0).id());
        assertTrue(Boolean.TRUE.equals(afterDelete.get(0).isDefault()));
    }

    @Test
    void testCompareProductsIncludesComputedMinPrice() {
        ProductVariant booster = variantRepository.findBySku("SEAL-SV8-PACK-EN").orElseThrow();
        ProductVariant binder = variantRepository.findBySku("ACC-VAULTX-9P-BLK").orElseThrow();
        Long boosterProductId = booster.getProduct().getId();
        Long binderProductId = binder.getProduct().getId();

        List<CatalogDtos.ProductDetailResponse> compared = catalogService.compareProducts(List.of(boosterProductId, binderProductId));
        assertEquals(2, compared.size());

        for (CatalogDtos.ProductDetailResponse p : compared) {
            assertNotNull(p.minPrice());
            assertTrue(p.minPrice().compareTo(BigDecimal.ZERO) > 0);
            BigDecimal expectedMin = p.variants().stream()
                    .filter(v -> Boolean.TRUE.equals(v.active()))
                    .map(CatalogDtos.VariantResponse::price)
                    .min(BigDecimal::compareTo)
                    .orElse(BigDecimal.ZERO);
            assertEquals(0, expectedMin.compareTo(p.minPrice()));
        }
    }

    @Test
    void testReturnRejectedOrderAllowsReviewAndDetailExposesFlashSalePrice() {
        // 1. Product in active flash sale exposes flashSalePrice on detail
        CatalogDtos.ProductDetailResponse mewDetail = catalogService.getProductDetail("mew-ex-151-165-sv151");
        boolean hasFlashSaleVariant = mewDetail.variants().stream()
                .anyMatch(v -> v.flashSalePrice() != null && v.flashSalePrice().compareTo(v.price()) < 0);
        assertTrue(hasFlashSaleVariant);

        // 2. Customer whose return request was rejected can still submit a review
        User u = registerFreshCustomer("rejrev");
        ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-BLK").orElseThrow();
        OrderDtos.OrderResponse ord = orderService.placeOrder(u.getId(), directOrderReq(sleeves.getId(), 1, "VIETQR", null, null, 0L));
        orderService.handlePaymentWebhook("VIETQR", new OrderDtos.PaymentWebhookRequest(
                ord.orderCode(), "PAY-REJREV", "IDEM-REJREV-" + ord.orderCode(), ord.grandTotal(), true, "{}"
        ));
        orderService.packOrder(ord.id(), new OrderDtos.PackingChecklistRequest(true, true, true, true, true, null, "OK"), "warehouse@pokevault.vn");
        orderService.shipOrder(ord.id(), new OrderDtos.ShipOrderRequest("GHN", "GHNREJREV", null), "warehouse@pokevault.vn");
        orderService.markDelivered(ord.id(), "warehouse@pokevault.vn");
        AftersalesService.ReturnRequestResponse rr = aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(ord.id(), "DAMAGED_IN_TRANSIT", "Test", List.of("https://example.com/v.mp4"), "POKE_POINT", null, null, null));
        aftersalesService.processReturnRequest(rr.id(), new AftersalesService.ProcessReturnRequest("REJECT", "Không đủ điều kiện", null, false), "cskh@pokevault.vn");

        AftersalesService.ReviewResponse rev = assertDoesNotThrow(() -> aftersalesService.submitReview(u.getId(),
                new AftersalesService.CreateReviewRequest(ord.items().get(0).id(), 4, "Sản phẩm đúng mô tả nhưng hộp hơi trầy nhẹ.", null, null)));
        assertEquals(4, rev.rating());
    }

    @Test
    void testOtpFlowsAndHtmlEmailLogsAcrossRegisterResetOrderAndPayment() {
        String email = "otpflow-" + UUID.randomUUID().toString().substring(0, 6) + "@test.vn";

        // 1. Register rejects wrong OTP, succeeds with valid OTP, logs OTP & WELCOME emails
        OtpService.OtpSendResult regOtp = authService.sendRegisterOtp(new AuthDtos.SendOtpRequest(email, "OTP Tester"));
        assertNotNull(regOtp.devOtpCode());
        assertThrows(BusinessException.class, () ->
                authService.register(new AuthDtos.RegisterRequest(email, "Secret123!", "OTP Tester", "0909123456", "000000")));

        AuthDtos.AuthResponse registered = authService.register(
                new AuthDtos.RegisterRequest(email, "Secret123!", "OTP Tester", "0909123456", regOtp.devOtpCode()));
        assertTrue(Boolean.TRUE.equals(registered.user().emailVerified()));
        Long uid = registered.user().id();

        // 2. Forgot / Reset Password via OTP
        OtpService.OtpSendResult resetOtp = authService.sendForgotPasswordOtp(new AuthDtos.SendOtpRequest(email, null));
        assertNotNull(resetOtp.devOtpCode());
        assertThrows(BusinessException.class, () ->
                authService.resetPassword(new AuthDtos.ResetPasswordRequest(email, "999999", "NewPass123!")));
        assertDoesNotThrow(() ->
                authService.resetPassword(new AuthDtos.ResetPasswordRequest(email, resetOtp.devOtpCode(), "NewPass123!")));
        assertDoesNotThrow(() -> authService.login(new AuthDtos.LoginRequest(email, "NewPass123!")));

        // 3. Order Confirmation OTP + HTML order email
        ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-CLR").orElseThrow();
        OtpService.OtpSendResult orderOtp = orderService.sendOrderConfirmOtp(uid);
        assertThrows(BusinessException.class, () -> orderService.placeOrder(uid,
                directOrderReqWithOtp(sleeves.getId(), 1, "VIETQR", "111111")));
        OrderDtos.OrderResponse ord = orderService.placeOrder(uid,
                directOrderReqWithOtp(sleeves.getId(), 1, "VIETQR", orderOtp.devOtpCode()));
        assertEquals(OrderStatus.PENDING_PAYMENT, ord.status());

        // 4. Payment Transfer Confirmation OTP bound to orderCode
        OtpService.OtpSendResult payOtp = orderService.sendPaymentConfirmOtp(ord.orderCode(), uid, false);
        assertThrows(BusinessException.class, () -> orderService.verifyPaymentConfirmOtp(ord.orderCode(), "222222"));
        assertDoesNotThrow(() -> orderService.verifyPaymentConfirmOtp(ord.orderCode(), payOtp.devOtpCode()));

        // Verify transactional HTML email logs were recorded
        List<EmailLog> logs = emailLogRepository.findTop50ByRecipientEmailIgnoreCaseOrderByCreatedAtDesc(email);
        assertTrue(logs.stream().anyMatch(l -> "OTP".equals(l.getMailType())));
        assertTrue(logs.stream().anyMatch(l -> "WELCOME".equals(l.getMailType())));
        assertTrue(logs.stream().anyMatch(l -> "PASSWORD_RESET".equals(l.getMailType())));
        assertTrue(logs.stream().anyMatch(l -> "ORDER_CREATED".equals(l.getMailType())));
    }

    @Test
    void testDatabaseDrivenStoreSettingsShippingZonesPoliciesAndFaqs() {
        User u = registerFreshCustomer("cmsdb");
        StorefrontConfigService.PublicStorefrontConfig cfg = storefrontConfigService.getPublicConfig();
        assertFalse(cfg.heroProducts().isEmpty(), "Hero products must come from DB products");
        assertTrue(cfg.shippingZones().size() >= 20, "Shipping zones must load from DB");
        assertTrue(cfg.policies().size() >= 4, "Store policies must load from DB");

        // Dynamically update COD limit & weekly checkin rewards in DB and verify immediate effect
        try {
            storefrontConfigService.updateSettingsBatch(Map.of(
                    "cod_max_amount", "500000",
                    "weekly_checkin_rewards", "150,150,250,250,350,350,1500"
            ));

            ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-CLR").orElseThrow();
            OrderDtos.CheckoutPreviewResponse quote = orderService.previewCheckout(u.getId(),
                    new OrderDtos.CheckoutPreviewRequest(
                            List.of(new OrderDtos.DirectItemInput(sleeves.getId(), 3)),
                            "TP. Hồ Chí Minh", "STANDARD", null, null, 0L
                    ));
            assertFalse(quote.codAllowed(), "Updated DB cod_max_amount=500000 must immediately block COD for subtotal > 500k");

            LoyaltyService.LoyaltyDashboardResponse dash = loyaltyService.getDashboard(u.getId());
            assertEquals(150L, dash.weeklySchedule().get(0).reward());
            assertEquals(1500L, dash.weeklySchedule().get(6).reward());

            SupportService.ChatbotResponse bot = supportService.askAiAssistant("Chính sách giao hàng & COD");
            assertTrue(bot.reply().contains("500.000"), "Chatbot FAQ answer must interpolate live DB cod_max_amount");
        } finally {
            storefrontConfigService.updateSettingsBatch(Map.of(
                    "cod_max_amount", "3000000",
                    "weekly_checkin_rewards", "100,100,200,200,300,300,1000"
            ));
        }
    }

    @Test
    void testStrictCommerceControlsSecurityPaymentExpiryAndReturnPointsRollback() {
        // 1. OAuth demo callback MUST block admin takeover & existing password accounts
        assertThrows(BusinessException.class, () -> authService.oauthLogin(
                new AuthDtos.OAuthLoginRequest("GOOGLE", "admin@pokevault.vn", "Attacker", null, "fake-sub")));
        assertThrows(BusinessException.class, () -> authService.oauthLogin(
                new AuthDtos.OAuthLoginRequest("GOOGLE", "trainer@pokevault.vn", "Attacker", null, "fake-sub")));

        // 2. Promotion validations: percentage > 100 and flash sale price >= base price MUST fail
        assertThrows(BusinessException.class, () -> promotionService.createVoucher(new PromotionService.CreateVoucherRequest(
                "BADPCT999", "Bad", null, "PERCENTAGE", "ALL", null,
                BigDecimal.valueOf(150), null, BigDecimal.ZERO, 10, 1,
                LocalDateTime.now().minusDays(1), LocalDateTime.now().plusDays(1))));

        ProductVariant sleeves = variantRepository.findBySku("ACC-DS-MATTE-CLR").orElseThrow();
        assertThrows(BusinessException.class, () -> promotionService.createFlashSale(new PromotionService.CreateFlashSaleRequest(
                "Bad Flash", null, LocalDateTime.now(), LocalDateTime.now().plusHours(2),
                List.of(new PromotionService.CreateFlashSaleItemReq(sleeves.getId(), sleeves.getPrice().add(BigDecimal.valueOf(10000)), 5, 1)))));

        // 3. Unpaid online order CANNOT be manually confirmed by staff & expired payment webhook auto-cancels
        User u = registerFreshCustomer("strictbiz");
        loyaltyService.creditPoints(u.getId(), 50_000L, "ADMIN_ADJUST", "TEST", "INIT", "Cấp điểm test");

        OrderDtos.OrderResponse ord = orderService.placeOrder(u.getId(),
                directOrderReq(sleeves.getId(), 1, "VIETQR", null, null, 20_000L));
        assertThrows(BusinessException.class, () -> orderService.confirmOrder(ord.id(), "admin@pokevault.vn"));

        // Force expire paymentExpiresAt and verify late webhook is rejected & order auto-cancelled
        Order entity = orderRepository.findById(ord.id()).orElseThrow();
        entity.setPaymentExpiresAt(LocalDateTime.now().minusMinutes(2));
        orderRepository.saveAndFlush(entity);

        assertThrows(BusinessException.class, () -> orderService.handlePaymentWebhook("VIETQR",
                new OrderDtos.PaymentWebhookRequest(ord.orderCode(), "LATE-TX", "IDEM-LATE-" + ord.orderCode(),
                        ord.grandTotal(), true, "{}")));
        assertEquals(OrderStatus.CANCELLED, orderRepository.findById(ord.id()).orElseThrow().getStatus());
        assertEquals(50_000L, loyaltyService.getBalance(u.getId()), "Spent points must be restored on expiry cancel");

        // 4. Return REFUND on order that spent PokéPoints must restore spent points AND refund grandTotal
        OrderDtos.OrderResponse ord2 = orderService.placeOrder(u.getId(),
                directOrderReq(sleeves.getId(), 1, "VIETQR", null, null, 20_000L));
        assertEquals(30_000L, loyaltyService.getBalance(u.getId()));
        orderService.handlePaymentWebhook("VIETQR",
                new OrderDtos.PaymentWebhookRequest(ord2.orderCode(), "PAY-RET-PTS", "IDEM-RP-" + ord2.orderCode(),
                        ord2.grandTotal(), true, "{}"));
        orderService.packOrder(ord2.id(), new OrderDtos.PackingChecklistRequest(true, true, true, true, true, null, "OK"), "warehouse@pokevault.vn");
        orderService.shipOrder(ord2.id(), new OrderDtos.ShipOrderRequest("GHN", "GHN-RP-01", null), "warehouse@pokevault.vn");
        orderService.markDelivered(ord2.id(), "warehouse@pokevault.vn");

        AftersalesService.ReturnRequestResponse rr = aftersalesService.submitReturnRequest(u.getId(),
                new AftersalesService.CreateReturnRequest(ord2.id(), "WRONG_ITEM", "Giao sai loại",
                        List.of("https://drive.google.com/video"), "BANK_TRANSFER", "MB", "123456789", "TEST USER"));
        aftersalesService.processReturnRequest(rr.id(),
                new AftersalesService.ProcessReturnRequest("REFUND", "Đã hoàn tiền ngân hàng", "BANK-REF-001", true),
                "cskh@pokevault.vn");
        assertEquals(50_000L, loyaltyService.getBalance(u.getId()), "Spent PokéPoints must be rolled back even when grandTotal is refunded via bank transfer");
    }

    private User registerFreshCustomer(String prefix) {
        String email = prefix + "-" + UUID.randomUUID().toString().substring(0, 6) + "@test.vn";
        OtpService.OtpSendResult otp = otpService.issueOtp(email, "REGISTER", null, "Test " + prefix, false);
        AuthDtos.AuthResponse res = authService.register(
                new AuthDtos.RegisterRequest(email, "Secret123!", "Test " + prefix, "0909123456", otp.devOtpCode()));
        return userRepository.findById(res.user().id()).orElseThrow();
    }

    private OrderDtos.PlaceOrderRequest directOrderReq(Long variantId, int qty, String payMethod,
                                                       String voucher, String shipVoucher, Long points) {
        return new OrderDtos.PlaceOrderRequest(
                List.of(new OrderDtos.DirectItemInput(variantId, qty)),
                null,
                "Nguyễn Văn Test",
                "0909123456",
                "TP. Hồ Chí Minh",
                "01 Võ Văn Ngân, Linh Chiểu, TP. Thủ Đức, TP. Hồ Chí Minh",
                "Giao giờ hành chính",
                payMethod,
                "STANDARD",
                "GHN",
                voucher,
                shipVoucher,
                points,
                null
        );
    }

    private OrderDtos.PlaceOrderRequest directOrderReqWithOtp(Long variantId, int qty, String payMethod, String otpCode) {
        return new OrderDtos.PlaceOrderRequest(
                List.of(new OrderDtos.DirectItemInput(variantId, qty)),
                null,
                "Nguyễn Văn Test",
                "0909123456",
                "TP. Hồ Chí Minh",
                "01 Võ Văn Ngân, Linh Chiểu, TP. Thủ Đức, TP. Hồ Chí Minh",
                "Giao giờ hành chính",
                payMethod,
                "STANDARD",
                "GHN",
                null,
                null,
                0L,
                otpCode
        );
    }
}
