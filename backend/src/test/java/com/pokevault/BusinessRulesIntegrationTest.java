package com.pokevault;

import com.pokevault.common.BusinessException;
import com.pokevault.modules.aftersales.AftersalesService;
import com.pokevault.modules.auth.AuthDtos;
import com.pokevault.modules.auth.AuthService;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.loyalty.LoyaltyService;
import com.pokevault.modules.order.Order;
import com.pokevault.modules.order.OrderDtos;
import com.pokevault.modules.order.OrderRepository;
import com.pokevault.modules.order.OrderService;
import com.pokevault.modules.order.OrderStatus;
import com.pokevault.modules.promotion.Voucher;
import com.pokevault.modules.promotion.VoucherRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;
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
        // Try buying 2 in 1 order -> must fail
        assertThrows(BusinessException.class, () -> orderService.placeOrder(u.getId(),
                directOrderReq(zapdos.getId(), 2, "VIETQR", null, null, 0L)));
    }

    private User registerFreshCustomer(String prefix) {
        String email = prefix + "-" + UUID.randomUUID().toString().substring(0, 6) + "@test.vn";
        AuthDtos.AuthResponse res = authService.register(new AuthDtos.RegisterRequest(email, "Secret123!", "Test " + prefix, "0909123456"));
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
                points
        );
    }
}
