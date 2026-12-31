package com.pokevault.modules.order;

import com.pokevault.common.BusinessException;
import com.pokevault.common.JsonUtils;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.AppProperties;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserAddress;
import com.pokevault.modules.auth.UserAddressRepository;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.cart.Cart;
import com.pokevault.modules.cart.CartItem;
import com.pokevault.modules.cart.CartService;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.inventory.InventoryService;
import com.pokevault.modules.loyalty.LoyaltyService;
import com.pokevault.modules.notification.OtpService;
import com.pokevault.modules.payment.PaymentTransaction;
import com.pokevault.modules.payment.PaymentTransactionRepository;
import com.pokevault.modules.promotion.FlashSaleItem;
import com.pokevault.modules.promotion.PromotionService;
import com.pokevault.modules.storefront.ShippingZone;
import com.pokevault.modules.storefront.StorefrontConfigService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final PaymentTransactionRepository paymentTxRepository;
    private final UserRepository userRepository;
    private final UserAddressRepository addressRepository;
    private final ProductVariantRepository variantRepository;
    private final ProductRepository productRepository;
    private final CartService cartService;
    private final InventoryService inventoryService;
    private final PromotionService promotionService;
    private final LoyaltyService loyaltyService;
    private final EmailNotificationService emailService;
    private final OtpService otpService;
    private final StorefrontConfigService storefrontConfigService;

    public OrderService(OrderRepository orderRepository,
                        PaymentTransactionRepository paymentTxRepository,
                        UserRepository userRepository,
                        UserAddressRepository addressRepository,
                        ProductVariantRepository variantRepository,
                        ProductRepository productRepository,
                        CartService cartService,
                        InventoryService inventoryService,
                        PromotionService promotionService,
                        LoyaltyService loyaltyService,
                        EmailNotificationService emailService,
                        OtpService otpService,
                        StorefrontConfigService storefrontConfigService) {
        this.orderRepository = orderRepository;
        this.paymentTxRepository = paymentTxRepository;
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.variantRepository = variantRepository;
        this.productRepository = productRepository;
        this.cartService = cartService;
        this.inventoryService = inventoryService;
        this.promotionService = promotionService;
        this.loyaltyService = loyaltyService;
        this.emailService = emailService;
        this.otpService = otpService;
        this.storefrontConfigService = storefrontConfigService;
    }

    @Transactional
    public OtpService.OtpSendResult sendOrderConfirmOtp(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        return otpService.issueOtp(user.getEmail(), "ORDER_CONFIRM", null, user.getFullName(), true);
    }

    @Transactional
    public OtpService.OtpSendResult sendPaymentConfirmOtp(String orderCode, Long userId, boolean isAdmin) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));
        if (!isAdmin && !order.getUser().getId().equals(userId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền xác thực thanh toán cho đơn hàng này");
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Đơn hàng không còn ở trạng thái chờ thanh toán");
        }
        return otpService.issueOtp(order.getUser().getEmail(), "PAYMENT_CONFIRM", orderCode, order.getUser().getFullName(), true);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public void verifyPaymentConfirmOtp(String orderCode, String otpCode) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));
        otpService.verifyAndConsume(order.getUser().getEmail(), "PAYMENT_CONFIRM", orderCode, otpCode);
    }

    private record ComputedQuote(
            List<PromotionService.PricedLineItem> pricedLines,
            List<OrderDtos.CheckoutLinePreview> previews,
            List<OrderDtos.ShippingOption> shippingOptions,
            String selectedShippingMethod,
            BigDecimal subtotal,
            PromotionService.VoucherEvaluation discountEval,
            PromotionService.VoucherEvaluation shippingEval,
            BigDecimal shippingFee,
            long maxUsablePoints,
            long pointsApplied,
            BigDecimal pointDiscount,
            BigDecimal grandTotal,
            boolean codAllowed,
            String codDisabledReason,
            boolean hasPreorder,
            boolean mixedPreorder,
            LocalDate expectedShipDate,
            long userBalance
    ) {}

    @Transactional(readOnly = true)
    public OrderDtos.CheckoutPreviewResponse previewCheckout(Long userId, OrderDtos.CheckoutPreviewRequest req) {
        ComputedQuote q = computeQuote(userId, req.directItems(), req.province(), req.shippingMethod(),
                req.voucherCode(), req.shippingVoucherCode(), req.pointsToUse(), false);
        return new OrderDtos.CheckoutPreviewResponse(
                q.previews(), q.shippingOptions(), q.selectedShippingMethod(), q.subtotal(),
                q.discountEval().voucher() != null ? q.discountEval().voucher().getCode() : null,
                q.discountEval().discountAmount(),
                q.shippingEval().voucher() != null ? q.shippingEval().voucher().getCode() : null,
                q.shippingFee(), q.shippingEval().discountAmount(),
                q.maxUsablePoints(), q.pointsApplied(), q.pointDiscount(), q.grandTotal(),
                q.codAllowed(), q.codDisabledReason(), q.hasPreorder(), q.mixedPreorder(),
                q.expectedShipDate(), q.userBalance()
        );
    }

    @Transactional
    public OrderDtos.OrderResponse placeOrder(Long userId, OrderDtos.PlaceOrderRequest req) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        if (req.otpCode() != null && !req.otpCode().isBlank()) {
            otpService.verifyAndConsume(user.getEmail(), "ORDER_CONFIRM", null, req.otpCode());
        }

        String receiverName = req.receiverName();
        String receiverPhone = req.receiverPhone();
        String province = req.shippingProvince();
        String fullAddress = req.shippingAddressFull();

        if (req.addressId() != null) {
            UserAddress addr = addressRepository.findByIdAndUserId(req.addressId(), userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy địa chỉ đã chọn"));
            receiverName = addr.getReceiverName();
            receiverPhone = addr.getPhone();
            province = addr.getProvince();
            fullAddress = addr.formatFullAddress();
        }

        if (receiverName == null || receiverName.isBlank() || receiverPhone == null || receiverPhone.isBlank()
                || province == null || province.isBlank() || fullAddress == null || fullAddress.isBlank()) {
            throw new BusinessException("Vui lòng chọn địa chỉ giao hàng hoặc nhập đầy đủ thông tin người nhận");
        }
        if (!receiverPhone.matches("^(03|05|07|08|09)[0-9]{8}$")) {
            throw new BusinessException("Số điện thoại nhận hàng Việt Nam không hợp lệ (10 chữ số, đầu 03/05/07/08/09)");
        }

        String paymentMethod = req.paymentMethod().trim().toUpperCase();
        if (!List.of("COD", "VIETQR", "MOMO").contains(paymentMethod)) {
            throw new BusinessException("Phương thức thanh toán không hỗ trợ: " + paymentMethod);
        }

        ComputedQuote q = computeQuote(userId, req.directItems(), province, req.shippingMethod(),
                req.voucherCode(), req.shippingVoucherCode(), req.pointsToUse(), true);

        if ("COD".equals(paymentMethod) && !q.codAllowed()) {
            throw new BusinessException(q.codDisabledReason());
        }

        // Validate & consume Flash Sale quotas
        for (PromotionService.PricedLineItem line : q.pricedLines()) {
            if (line.flashSaleItemId() != null) {
                long bought = orderRepository.sumUserBoughtFlashSaleQty(userId, line.flashSaleItemId());
                promotionService.consumeFlashSaleQuota(line.flashSaleItemId(), line.quantity(), bought);
            }
        }

        boolean onlinePayment = !"COD".equals(paymentMethod);
        LocalDateTime now = LocalDateTime.now();
        int reserveMins = storefrontConfigService.getReservationMinutes();
        LocalDateTime expiresAt = onlinePayment ? now.plusMinutes(reserveMins) : null;

        Order order = new Order();
        order.setOrderCode(generateOrderCode());
        order.setUser(user);
        order.setStatus(onlinePayment ? OrderStatus.PENDING_PAYMENT : OrderStatus.PENDING_CONFIRM);
        order.setPaymentMethod(paymentMethod);
        order.setPaymentStatus("UNPAID");
        order.setShippingMethod(q.selectedShippingMethod());
        order.setShippingCarrier(req.shippingCarrier() != null && !req.shippingCarrier().isBlank()
                ? req.shippingCarrier()
                : ("EXPRESS".equals(q.selectedShippingMethod()) ? "PokéVault Express Nội Thành" : "Giao Hàng Nhanh (GHN)"));
        order.setReceiverName(receiverName.trim());
        order.setReceiverPhone(receiverPhone.trim());
        order.setShippingProvince(province.trim());
        order.setShippingAddressFull(fullAddress.trim());
        order.setCustomerNote(req.customerNote());
        order.setSubtotal(q.subtotal());
        order.setVoucherCode(q.discountEval().voucher() != null ? q.discountEval().voucher().getCode() : null);
        order.setVoucherDiscount(q.discountEval().discountAmount());
        order.setShippingVoucherCode(q.shippingEval().voucher() != null ? q.shippingEval().voucher().getCode() : null);
        order.setShippingFee(q.shippingFee());
        order.setShippingDiscount(q.shippingEval().discountAmount());
        order.setPointsUsed(q.pointsApplied());
        order.setPointDiscount(q.pointDiscount());
        order.setGrandTotal(q.grandTotal());
        order.setPreorder(q.hasPreorder());
        order.setExpectedShipDate(q.expectedShipDate());
        order.setPaymentExpiresAt(expiresAt);

        for (PromotionService.PricedLineItem line : q.pricedLines()) {
            ProductVariant v = line.variant();
            Product p = v.getProduct();
            OrderItem oi = new OrderItem();
            oi.setOrder(order);
            oi.setProductId(p.getId());
            oi.setVariantId(v.getId());
            oi.setFlashSaleItemId(line.flashSaleItemId());
            oi.setProductName(p.getName());
            oi.setProductSlug(p.getSlug());
            oi.setProductImage(p.getBaseImageUrl());
            oi.setVariantSummary(v.buildSummaryLabel());
            oi.setSku(v.getSku());
            oi.setQuantity(line.quantity());
            oi.setUnitPrice(line.effectiveUnitPrice());
            oi.setLineTotal(line.effectiveUnitPrice().multiply(BigDecimal.valueOf(line.quantity())));
            order.getItems().add(oi);
        }

        addHistory(order, null, order.getStatus(),
                onlinePayment
                        ? "Đơn hàng đã tạo, giữ chỗ tồn kho " + reserveMins + " phút chờ thanh toán " + paymentMethod
                        : "Đơn hàng COD đã tạo, đang chờ cửa hàng xác nhận",
                user.getEmail());

        order = orderRepository.saveAndFlush(order);

        // Lock or deduct stock with Optimistic Locking
        for (OrderItem oi : order.getItems()) {
            if (onlinePayment) {
                inventoryService.reserveStock(order.getId(), order.getOrderCode(), oi.getVariantId(), oi.getQuantity(), expiresAt, user.getEmail());
            } else {
                inventoryService.deductDirectStock(order.getOrderCode(), oi.getVariantId(), oi.getQuantity(), user.getEmail());
            }
        }

        // Consume vouchers
        if (q.discountEval().voucher() != null) {
            promotionService.consumeVoucher(q.discountEval().voucher(), userId, order.getId(), q.discountEval().discountAmount());
        }
        if (q.shippingEval().voucher() != null) {
            promotionService.consumeVoucher(q.shippingEval().voucher(), userId, order.getId(), q.shippingEval().discountAmount());
        }

        // Spend PokéPoints
        if (q.pointsApplied() > 0) {
            loyaltyService.spendPoints(userId, q.pointsApplied(), "ORDER", order.getOrderCode(),
                    "Sử dụng PokéPoint giảm giá cho đơn " + order.getOrderCode());
        }

        // Create Payment Transaction
        PaymentTransaction tx = new PaymentTransaction();
        tx.setOrder(order);
        tx.setProvider(paymentMethod);
        tx.setAmount(order.getGrandTotal());
        tx.setStatus("PENDING");
        String transferContent = "POKEVAULT " + order.getOrderCode();
        tx.setTransferContent(transferContent);
        if ("VIETQR".equals(paymentMethod) || "MOMO".equals(paymentMethod)) {
            tx.setQrUrl(buildVietQrUrl(order.getGrandTotal(), transferContent));
        }
        paymentTxRepository.save(tx);

        // Clear cart if placed from cart, or remove only purchased variants when splitting cart
        if (req.directItems() == null || req.directItems().isEmpty()) {
            cartService.clearCart(userId);
        } else {
            List<Long> purchasedVariantIds = order.getItems().stream().map(OrderItem::getVariantId).toList();
            cartService.removePurchasedVariants(userId, purchasedVariantIds);
        }

        emailService.sendOrderCreatedEmail(order, tx);

        return toResponse(order);
    }

    @Transactional(noRollbackFor = BusinessException.class)
    public OrderDtos.OrderResponse handlePaymentWebhook(String provider, OrderDtos.PaymentWebhookRequest req) {
        // Idempotency check
        Optional<PaymentTransaction> existingByIdem = paymentTxRepository.findByIdempotencyKey(req.idempotencyKey());
        if (existingByIdem.isPresent() && "SUCCESS".equals(existingByIdem.get().getStatus())) {
            log.info("Idempotent webhook ignored for key={}", req.idempotencyKey());
            return toResponse(existingByIdem.get().getOrder());
        }

        final Order targetOrder = orderRepository.findByOrderCode(req.orderCode())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + req.orderCode()));

        PaymentTransaction tx = paymentTxRepository.findTopByOrderIdOrderByCreatedAtDesc(targetOrder.getId())
                .orElseGet(() -> {
                    PaymentTransaction t = new PaymentTransaction();
                    t.setOrder(targetOrder);
                    t.setProvider(provider);
                    t.setAmount(targetOrder.getGrandTotal());
                    return t;
                });

        Order order = targetOrder;

        if ("PAID".equals(order.getPaymentStatus())) {
            return toResponse(order);
        }

        if (order.getStatus() == OrderStatus.CANCELLED) {
            throw new BusinessException("Đơn hàng đã bị hủy hoặc quá hạn giữ chỗ, không thể xác nhận thanh toán");
        }

        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Đơn hàng không ở trạng thái chờ thanh toán trực tuyến");
        }

        if (req.success() && order.getPaymentExpiresAt() != null && order.getPaymentExpiresAt().isBefore(LocalDateTime.now())) {
            performCancelOrder(order, "Tự động hủy do quá thời hạn thanh toán " + storefrontConfigService.getReservationMinutes() + " phút", "SYSTEM_EXPIRY");
            throw new BusinessException("Đơn hàng đã quá thời hạn giữ chỗ thanh toán và đã tự động hủy");
        }

        tx.setExternalTxId(req.externalTxId());
        tx.setIdempotencyKey(req.idempotencyKey());
        tx.setRawPayload(req.rawPayload());

        if (req.success()) {
            if (req.amount() != null && req.amount().compareTo(order.getGrandTotal()) < 0) {
                throw new BusinessException("Số tiền thanh toán không đủ so với giá trị đơn hàng");
            }
            tx.setStatus("SUCCESS");
            tx.setPaidAt(LocalDateTime.now());
            paymentTxRepository.save(tx);

            inventoryService.commitReservations(order.getId(), order.getOrderCode(), "PAYMENT_GATEWAY");

            OrderStatus from = order.getStatus();
            order.setPaymentStatus("PAID");
            order.setStatus(OrderStatus.CONFIRMED);
            order.setConfirmedAt(LocalDateTime.now());
            addHistory(order, from, OrderStatus.CONFIRMED,
                    "Thanh toán " + provider + " thành công (Mã GD: " + req.externalTxId() + "). Đơn tự động xác nhận.",
                    "PAYMENT_GATEWAY");

            incrementProductSoldCount(order);
            order = orderRepository.save(order);

            emailService.sendPaymentConfirmedEmail(order, provider, req.externalTxId());
        } else {
            tx.setStatus("FAILED");
            paymentTxRepository.save(tx);
            order.setPaymentStatus("FAILED");
            addHistory(order, order.getStatus(), order.getStatus(),
                    "Thanh toán " + provider + " thất bại. Khách hàng có thể thử lại trước khi hết hạn giữ kho.",
                    "PAYMENT_GATEWAY");
            order = orderRepository.save(order);
        }

        return toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse cancelOrderByCustomer(Long userId, Long orderId, String reason) {
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT && order.getStatus() != OrderStatus.PENDING_CONFIRM) {
            throw new BusinessException("Chỉ có thể tự hủy đơn khi đang chờ thanh toán hoặc chờ xác nhận");
        }
        return performCancelOrder(order, reason, order.getUser().getEmail());
    }

    @Transactional
    public OrderDtos.OrderResponse adminCancelOrder(Long orderId, String reason, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (!order.getStatus().canTransitionTo(OrderStatus.CANCELLED)) {
            throw new BusinessException("Không thể hủy đơn ở trạng thái hiện tại: " + order.getStatus());
        }
        return performCancelOrder(order, reason, actor);
    }

    @Transactional
    public OrderDtos.OrderResponse confirmOrder(Long orderId, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (order.getStatus() == OrderStatus.PENDING_PAYMENT) {
            throw new BusinessException("Đơn hàng thanh toán trực tuyến chưa được thanh toán, không thể xác nhận thủ công khi chưa nhận tiền");
        }
        transition(order, OrderStatus.CONFIRMED, "Cửa hàng đã xác nhận đơn hàng và đủ tồn kho", actor);
        order.setConfirmedAt(LocalDateTime.now());
        incrementProductSoldCount(order);
        order = orderRepository.save(order);
        emailService.sendOrderStatusEmail(order.getUser().getEmail(), order.getOrderCode(),
                "Đơn hàng đã được xác nhận", "Đơn hàng " + order.getOrderCode() + " đã được xác nhận và chuẩn bị đóng gói.");
        return toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse packOrder(Long orderId, OrderDtos.PackingChecklistRequest checklist, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        if (!checklist.sleeveProtected() || !checklist.toploaderProtected() || !checklist.bubbleWrapped()) {
            throw new BusinessException("Checklist đóng gói TCG bắt buộc xác nhận Sleeve, Toploader và Xốp hơi chống sốc");
        }
        order.setPackingChecklistJson(JsonUtils.toJson(checklist));
        order.setPackingProofUrl(checklist.packingProofUrl());
        transition(order, OrderStatus.PACKING,
                "Đã hoàn tất đóng gói 4 lớp chuẩn TCG" + (checklist.note() != null ? " - " + checklist.note() : ""), actor);
        return toResponse(orderRepository.save(order));
    }

    @Transactional
    public OrderDtos.OrderResponse shipOrder(Long orderId, OrderDtos.ShipOrderRequest req, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        order.setShippingCarrier(req.shippingCarrier().trim());
        order.setTrackingCode(req.trackingCode().trim());
        order.setShippedAt(LocalDateTime.now());
        transition(order, OrderStatus.SHIPPING,
                "Đã bàn giao cho " + req.shippingCarrier() + " • Mã vận đơn: " + req.trackingCode(), actor);
        order = orderRepository.save(order);
        emailService.sendOrderStatusEmail(order.getUser().getEmail(), order.getOrderCode(),
                "Đơn hàng đang được giao",
                "Đơn " + order.getOrderCode() + " đã bàn giao cho " + req.shippingCarrier() + " (Mã vận đơn: " + req.trackingCode() + ").");
        return toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse markDelivered(Long orderId, String actor) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        order.setDeliveredAt(LocalDateTime.now());
        if ("COD".equals(order.getPaymentMethod())) {
            order.setPaymentStatus("PAID");
            paymentTxRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId()).ifPresent(tx -> {
                tx.setStatus("SUCCESS");
                tx.setPaidAt(LocalDateTime.now());
                paymentTxRepository.save(tx);
            });
        }
        transition(order, OrderStatus.DELIVERED, "Đơn hàng đã giao thành công đến người nhận", actor);
        order = orderRepository.save(order);
        emailService.sendOrderStatusEmail(order.getUser().getEmail(), order.getOrderCode(),
                "Giao hàng thành công",
                "Đơn hàng " + order.getOrderCode() + " đã giao thành công! Vui lòng quay video unbox khi mở hàng và đánh giá để nhận PokéPoint.");
        return toResponse(order);
    }

    @Transactional
    public OrderDtos.OrderResponse completeOrder(Long orderId, Long customerId, String actor) {
        Order order = customerId != null
                ? orderRepository.findByIdAndUserId(orderId, customerId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"))
                : orderRepository.findById(orderId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));

        transition(order, OrderStatus.COMPLETED, "Khách hàng xác nhận đã nhận hàng và hài lòng", actor);
        order.setCompletedAt(LocalDateTime.now());
        if (!Boolean.TRUE.equals(order.getPointsEarnedAwarded())) {
            double earnRate = storefrontConfigService.getPointEarnRate();
            long earned = Math.round(order.getSubtotal().doubleValue() * earnRate);
            if (earned > 0) {
                loyaltyService.creditPoints(order.getUser().getId(), earned, "EARN_ORDER", "ORDER",
                        order.getOrderCode(), "Tích " + Math.round(earnRate * 100) + "% PokéPoint khi hoàn tất đơn " + order.getOrderCode());
            }
            order.setPointsEarnedAwarded(true);
        }
        return toResponse(orderRepository.save(order));
    }

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void expireUnpaidOrders() {
        List<Order> expired = orderRepository.findByStatusAndPaymentExpiresAtBefore(OrderStatus.PENDING_PAYMENT, LocalDateTime.now());
        int reserveMins = storefrontConfigService.getReservationMinutes();
        for (Order order : expired) {
            log.info("Auto-cancelling expired unpaid order {}", order.getOrderCode());
            performCancelOrder(order, "Tự động hủy do quá thời hạn thanh toán " + reserveMins + " phút", "SYSTEM_SCHEDULER");
        }
    }

    @Scheduled(fixedDelay = 300000)
    @Transactional
    public void autoCompleteDeliveredOrders() {
        int windowDays = storefrontConfigService.getReturnWindowDays();
        LocalDateTime cutoff = LocalDateTime.now().minusDays(windowDays);
        List<Order> dueOrders = orderRepository.findByStatusAndDeliveredAtBefore(OrderStatus.DELIVERED, cutoff);
        for (Order order : dueOrders) {
            log.info("Auto-completing delivered order {} after {} days", order.getOrderCode(), windowDays);
            completeOrder(order.getId(), null, "SYSTEM_AUTO_COMPLETE");
        }
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> listCustomerOrders(Long userId) {
        return orderRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderResponse getCustomerOrder(Long userId, Long orderId) {
        Order order = orderRepository.findByIdAndUserId(orderId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        return toResponse(order);
    }

    @Transactional(readOnly = true)
    public Order getOrderEntityForInvoice(Long userId, boolean isStaff, Long orderId) {
        Order order = isStaff
                ? orderRepository.findById(orderId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"))
                : orderRepository.findByIdAndUserId(orderId, userId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));
        order.getItems().size();
        return order;
    }

    @Transactional(readOnly = true)
    public List<OrderDtos.OrderResponse> listAdminOrders(OrderStatus status) {
        List<Order> list = status != null
                ? orderRepository.findByStatusOrderByCreatedAtDesc(status)
                : orderRepository.findAllByOrderByCreatedAtDesc();
        return list.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public String getOrderPaymentMethod(String orderCode) {
        return orderRepository.findByOrderCode(orderCode)
                .map(Order::getPaymentMethod)
                .orElse("VIETQR");
    }

    @Transactional(readOnly = true)
    public void verifyPaymentSimulateAccess(String orderCode, Long userId, boolean isAdmin) {
        Order order = orderRepository.findByOrderCode(orderCode)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng: " + orderCode));
        if (!isAdmin && !order.getUser().getId().equals(userId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền thao tác thanh toán cho đơn hàng này");
        }
    }

    private OrderDtos.OrderResponse performCancelOrder(Order order, String reason, String actor) {
        OrderStatus prev = order.getStatus();
        boolean wasPaid = "PAID".equalsIgnoreCase(order.getPaymentStatus());
        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelReason(reason);

        if (prev == OrderStatus.CONFIRMED || prev == OrderStatus.PACKING) {
            decrementProductSoldCount(order);
        }

        String historyNote = "Hủy đơn hàng: " + reason;
        if (wasPaid) {
            order.setPaymentStatus("REFUNDED");
            paymentTxRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId()).ifPresent(tx -> {
                tx.setStatus("REFUNDED");
                paymentTxRepository.save(tx);
            });
            if (order.getGrandTotal() != null && order.getGrandTotal().compareTo(BigDecimal.ZERO) > 0) {
                long refundAmount = order.getGrandTotal().longValue();
                loyaltyService.creditPoints(order.getUser().getId(), refundAmount, "EARN_REFUND",
                        "ORDER_CANCEL_REFUND", order.getOrderCode(),
                        "Hoàn tiền đơn đã thanh toán " + order.getOrderCode() + " do hủy đơn");
                historyNote += " (Đã hoàn " + refundAmount + "₫ vào ví điểm)";
            }
        }
        addHistory(order, prev, OrderStatus.CANCELLED, historyNote, actor);

        // Release reserved stock or restore deducted stock
        boolean releasedRes = inventoryService.releaseReservations(order.getId(), order.getOrderCode(), "Nhả giữ chỗ do hủy đơn", actor);
        if (!releasedRes) {
            for (OrderItem oi : order.getItems()) {
                inventoryService.restoreStock(order.getOrderCode(), oi.getVariantId(), oi.getQuantity(),
                        "CANCEL_RESTOCK", "Hoàn tồn kho do hủy đơn " + order.getOrderCode(), actor);
            }
        }

        // Restore flash sale quotas
        for (OrderItem oi : order.getItems()) {
            promotionService.restoreFlashSaleQuota(oi.getFlashSaleItemId(), oi.getQuantity());
        }

        // Refund vouchers
        promotionService.refundVouchersForOrder(order.getId());

        // Refund spent PokéPoints
        if (order.getPointsUsed() != null && order.getPointsUsed() > 0) {
            loyaltyService.creditPoints(order.getUser().getId(), order.getPointsUsed(), "ROLLBACK_ORDER", "ORDER",
                    order.getOrderCode(), "Hoàn lại PokéPoint do hủy đơn " + order.getOrderCode());
        }

        order = orderRepository.save(order);
        emailService.sendOrderStatusEmail(order.getUser().getEmail(), order.getOrderCode(),
                "Đơn hàng đã hủy", "Đơn hàng " + order.getOrderCode() + " đã được hủy. Lý do: " + reason);
        return toResponse(order);
    }

    private ComputedQuote computeQuote(Long userId,
                                       List<OrderDtos.DirectItemInput> directItems,
                                       String province,
                                       String requestedShippingMethod,
                                       String voucherCode,
                                       String shippingVoucherCode,
                                       Long pointsToUse,
                                       boolean strictValidation) {
        List<PromotionService.PricedLineItem> pricedLines = new ArrayList<>();
        List<OrderDtos.CheckoutLinePreview> previews = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        boolean hasPreorder = false;
        boolean hasInStock = false;
        LocalDate latestRelease = null;

        if (directItems != null && !directItems.isEmpty()) {
            Map<Long, Integer> mergedQty = new LinkedHashMap<>();
            for (OrderDtos.DirectItemInput di : directItems) {
                if (di.quantity() == null || di.quantity() < 1) {
                    throw new BusinessException("Số lượng sản phẩm phải từ 1 trở lên");
                }
                mergedQty.merge(di.variantId(), di.quantity(), Integer::sum);
            }
            for (Map.Entry<Long, Integer> entry : mergedQty.entrySet()) {
                ProductVariant v = variantRepository.findById(entry.getKey())
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm #" + entry.getKey()));
                validateVariantOrderable(v);
                appendLine(v, entry.getValue(), pricedLines, previews);
            }
        } else {
            Cart cart = cartService.getOrCreateCart(userId);
            if (cart.getItems().isEmpty()) {
                throw new BusinessException("Giỏ hàng đang trống");
            }
            for (CartItem ci : cart.getItems()) {
                validateVariantOrderable(ci.getVariant());
                appendLine(ci.getVariant(), ci.getQuantity(), pricedLines, previews);
            }
        }

        for (PromotionService.PricedLineItem line : pricedLines) {
            if (line.flashSaleItemId() != null) {
                Optional<FlashSaleItem> fsOpt = promotionService.findActiveFlashSaleForVariant(line.variant().getId());
                if (fsOpt.isPresent()) {
                    FlashSaleItem fs = fsOpt.get();
                    long bought = orderRepository.sumUserBoughtFlashSaleQty(userId, fs.getId());
                    if (bought + line.quantity() > fs.getMaxPerUser()) {
                        throw new BusinessException("Mỗi tài khoản chỉ được mua tối đa " + fs.getMaxPerUser()
                                + " suất Flash Sale cho sản phẩm " + line.variant().getProduct().getName());
                    }
                    if (line.quantity() > fs.getRemainingQuota()) {
                        throw new BusinessException("Số suất Flash Sale không đủ cho " + line.variant().getProduct().getName()
                                + " (còn lại: " + fs.getRemainingQuota() + " suất)");
                    }
                }
            }
        }

        for (OrderDtos.CheckoutLinePreview p : previews) {
            if (strictValidation && p.quantity() > p.availableStock()) {
                throw new BusinessException(HttpStatus.CONFLICT, "Sản phẩm " + p.productName() + " không đủ tồn kho (còn: " + p.availableStock() + ")");
            }
            subtotal = subtotal.add(p.lineTotal());
            if (Boolean.TRUE.equals(p.preorder())) {
                hasPreorder = true;
                if (p.expectedReleaseDate() != null && (latestRelease == null || p.expectedReleaseDate().isAfter(latestRelease))) {
                    latestRelease = p.expectedReleaseDate();
                }
            } else {
                hasInStock = true;
            }
        }

        List<OrderDtos.ShippingOption> options = buildShippingOptions(province);
        String chosenMethod = (requestedShippingMethod != null && options.stream().anyMatch(o -> o.method().equalsIgnoreCase(requestedShippingMethod)))
                ? requestedShippingMethod.toUpperCase()
                : "STANDARD";
        BigDecimal shippingFee = options.stream()
                .filter(o -> o.method().equals(chosenMethod))
                .findFirst().map(OrderDtos.ShippingOption::fee)
                .orElse(BigDecimal.valueOf(35_000));

        PromotionService.VoucherEvaluation discountEval = promotionService.evaluateDiscountVoucher(userId, voucherCode, pricedLines);
        PromotionService.VoucherEvaluation shippingEval = promotionService.evaluateShippingVoucher(userId, shippingVoucherCode, subtotal, shippingFee);

        long userBalance = loyaltyService.getBalance(userId);
        BigDecimal afterVoucher = subtotal.subtract(discountEval.discountAmount()).max(BigDecimal.ZERO);
        long maxByPercent = afterVoucher.multiply(BigDecimal.valueOf(storefrontConfigService.getMaxPointDiscountPercent()))
                .divide(BigDecimal.valueOf(100), 0, RoundingMode.FLOOR).longValue();
        long maxUsablePoints = Math.min(userBalance, maxByPercent);

        long reqPoints = pointsToUse != null && pointsToUse > 0 ? pointsToUse : 0L;
        if (strictValidation && reqPoints > maxUsablePoints) {
            throw new BusinessException("Số PokéPoint áp dụng vượt giới hạn cho phép (tối đa: " + maxUsablePoints + " điểm)");
        }
        long appliedPoints = Math.min(reqPoints, maxUsablePoints);
        BigDecimal pointDiscount = BigDecimal.valueOf(appliedPoints);

        BigDecimal netShipping = shippingFee.subtract(shippingEval.discountAmount()).max(BigDecimal.ZERO);
        BigDecimal grandTotal = afterVoucher.subtract(pointDiscount).max(BigDecimal.ZERO).add(netShipping);

        BigDecimal codLimit = storefrontConfigService.getCodMaxAmount();
        boolean codAllowed = grandTotal.compareTo(codLimit) <= 0 && !hasPreorder;
        String codDisabledReason = null;
        if (hasPreorder) {
            codDisabledReason = "Đơn hàng Pre-order Set mới yêu cầu thanh toán trực tuyến để giữ suất";
        } else if (grandTotal.compareTo(codLimit) > 0) {
            String formattedLimit = String.format(Locale.forLanguageTag("vi-VN"), "%,d₫", codLimit.longValue());
            codDisabledReason = "Đơn hàng giá trị cao trên " + formattedLimit + " không hỗ trợ COD để đảm bảo an toàn thẻ hiếm";
        }

        return new ComputedQuote(
                pricedLines, previews, options, chosenMethod, subtotal,
                discountEval, shippingEval, shippingFee, maxUsablePoints,
                appliedPoints, pointDiscount, grandTotal, codAllowed, codDisabledReason,
                hasPreorder, hasPreorder && hasInStock, latestRelease, userBalance
        );
    }

    private void validateVariantOrderable(ProductVariant v) {
        if (!Boolean.TRUE.equals(v.getActive()) || !Boolean.TRUE.equals(v.getProduct().getActive())) {
            throw new BusinessException("Sản phẩm " + v.getProduct().getName() + " (" + v.getSku() + ") hiện đã ngừng kinh doanh");
        }
    }

    private void appendLine(ProductVariant v, int qty,
                            List<PromotionService.PricedLineItem> pricedLines,
                            List<OrderDtos.CheckoutLinePreview> previews) {
        Product p = v.getProduct();
        Optional<FlashSaleItem> fsOpt = promotionService.findActiveFlashSaleForVariant(v.getId());
        BigDecimal effectivePrice = fsOpt.map(FlashSaleItem::getSalePrice).orElse(v.getPrice());
        BigDecimal lineTotal = effectivePrice.multiply(BigDecimal.valueOf(qty));

        pricedLines.add(new PromotionService.PricedLineItem(v, qty, effectivePrice, fsOpt.map(FlashSaleItem::getId).orElse(null)));
        previews.add(new OrderDtos.CheckoutLinePreview(
                v.getId(), p.getId(), p.getName(), p.getSlug(), p.getBaseImageUrl(),
                v.getSku(), v.buildSummaryLabel(), p.getPreorder(), p.getExpectedReleaseDate(),
                qty, v.getAvailableStock(), v.getPrice(), effectivePrice, fsOpt.isPresent(), lineTotal
        ));
    }

    private List<OrderDtos.ShippingOption> buildShippingOptions(String province) {
        Optional<ShippingZone> zoneOpt = storefrontConfigService.findShippingZoneForProvince(province);
        List<OrderDtos.ShippingOption> list = new ArrayList<>();
        if (zoneOpt.isPresent()) {
            ShippingZone zone = zoneOpt.get();
            List<String> carriers = JsonUtils.fromJsonList(zone.getCarriersJson());
            if (Boolean.TRUE.equals(zone.getExpressEnabled())) {
                List<String> expressCarriers = carriers.stream()
                        .filter(c -> c.toLowerCase().contains("express") || c.toLowerCase().contains("ahamove") || c.toLowerCase().contains("nội thành"))
                        .toList();
                list.add(new OrderDtos.ShippingOption(
                        "EXPRESS",
                        "Giao hỏa tốc nội thành (Shipper TCG)",
                        zone.getExpressEta() != null ? zone.getExpressEta() : "2 - 4 giờ",
                        zone.getExpressFee(),
                        expressCarriers.isEmpty() ? carriers : expressCarriers
                ));
            }
            list.add(new OrderDtos.ShippingOption(
                    "STANDARD",
                    Boolean.TRUE.equals(zone.getMetro())
                            ? "Giao tiêu chuẩn (Chống sốc 4 lớp)"
                            : "Giao tiêu chuẩn liên tỉnh (Chống sốc 4 lớp)",
                    zone.getStandardEta(),
                    zone.getStandardFee(),
                    carriers
            ));
            return list;
        }
        // Fallback if province not yet added to shipping_zones table
        list.add(new OrderDtos.ShippingOption(
                "STANDARD",
                "Giao tiêu chuẩn liên tỉnh (Chống sốc 4 lớp)",
                "2 - 4 ngày",
                BigDecimal.valueOf(35_000),
                List.of("Giao Hàng Nhanh (GHN)", "Giao Hàng Tiết Kiệm (GHTK)", "Viettel Post")
        ));
        return list;
    }

    private void transition(Order order, OrderStatus target, String note, String actor) {
        if (!order.getStatus().canTransitionTo(target)) {
            throw new BusinessException("Không thể chuyển đơn hàng từ trạng thái " + order.getStatus() + " sang " + target);
        }
        OrderStatus from = order.getStatus();
        order.setStatus(target);
        addHistory(order, from, target, note, actor);
    }

    private void addHistory(Order order, OrderStatus from, OrderStatus to, String note, String actor) {
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setFromStatus(from != null ? from.name() : null);
        h.setToStatus(to.name());
        h.setNote(note);
        h.setChangedBy(actor);
        order.getStatusHistories().add(h);
    }

    private void incrementProductSoldCount(Order order) {
        for (OrderItem oi : order.getItems()) {
            productRepository.findById(oi.getProductId()).ifPresent(p -> {
                p.setSoldCount(p.getSoldCount() + oi.getQuantity());
                productRepository.save(p);
            });
        }
    }

    private void decrementProductSoldCount(Order order) {
        for (OrderItem oi : order.getItems()) {
            productRepository.findById(oi.getProductId()).ifPresent(p -> {
                p.setSoldCount(Math.max(0, p.getSoldCount() - oi.getQuantity()));
                productRepository.save(p);
            });
        }
    }

    private String generateOrderCode() {
        String datePart = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyMMdd"));
        int rand = 10000 + new Random().nextInt(90000);
        return "PV" + datePart + rand;
    }

    private String buildVietQrUrl(BigDecimal amount, String content) {
        String bankId = storefrontConfigService.getVietQrBankId();
        String accountNo = storefrontConfigService.getVietQrAccountNo();
        String accountName = storefrontConfigService.getVietQrAccountName();
        String addInfo = URLEncoder.encode(content, StandardCharsets.UTF_8);
        String accName = URLEncoder.encode(accountName, StandardCharsets.UTF_8);
        return "https://img.vietqr.io/image/" + bankId + "-" + accountNo
                + "-compact2.png?amount=" + amount.longValue() + "&addInfo=" + addInfo + "&accountName=" + accName;
    }

    public OrderDtos.OrderResponse toResponse(Order o) {
        OrderDtos.PackingChecklistRequest checklist = JsonUtils.fromJson(o.getPackingChecklistJson(), OrderDtos.PackingChecklistRequest.class);
        List<OrderDtos.OrderItemResponse> itemDtos = o.getItems().stream()
                .map(i -> new OrderDtos.OrderItemResponse(
                        i.getId(), i.getProductId(), i.getVariantId(), i.getProductName(), i.getProductSlug(),
                        i.getProductImage(), i.getVariantSummary(), i.getSku(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal()))
                .toList();
        List<OrderDtos.StatusHistoryResponse> histDtos = o.getStatusHistories().stream()
                .map(h -> new OrderDtos.StatusHistoryResponse(h.getFromStatus(), h.getToStatus(), h.getNote(), h.getChangedBy(), h.getCreatedAt()))
                .toList();

        OrderDtos.PaymentInfoResponse payInfo = paymentTxRepository.findTopByOrderIdOrderByCreatedAtDesc(o.getId())
                .map(tx -> new OrderDtos.PaymentInfoResponse(
                        tx.getProvider(), tx.getStatus(), tx.getAmount(),
                        storefrontConfigService.getVietQrBankId(), storefrontConfigService.getVietQrAccountNo(),
                        storefrontConfigService.getVietQrAccountName(), tx.getTransferContent(),
                        tx.getQrUrl(), o.getPaymentExpiresAt(), tx.getPaidAt()
                )).orElse(null);

        return new OrderDtos.OrderResponse(
                o.getId(), o.getOrderCode(), o.getUser().getId(), o.getUser().getEmail(),
                o.getStatus(), o.getPaymentMethod(), o.getPaymentStatus(),
                o.getShippingMethod(), o.getShippingCarrier(), o.getTrackingCode(),
                o.getReceiverName(), o.getReceiverPhone(), o.getShippingProvince(), o.getShippingAddressFull(),
                o.getCustomerNote(), o.getSubtotal(), o.getVoucherCode(), o.getVoucherDiscount(),
                o.getShippingVoucherCode(), o.getShippingFee(), o.getShippingDiscount(),
                o.getPointsUsed(), o.getPointDiscount(), o.getGrandTotal(),
                o.getPreorder(), o.getExpectedShipDate(), checklist, o.getPackingProofUrl(),
                o.getCancelReason(), o.getPaymentExpiresAt(), o.getConfirmedAt(), o.getShippedAt(),
                o.getDeliveredAt(), o.getCompletedAt(), o.getCreatedAt(),
                itemDtos, histDtos, payInfo
        );
    }
}
