package com.pokevault.modules.order;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record DirectItemInput(Long variantId, @Min(1) Integer quantity) {}

    public record CheckoutPreviewRequest(
            List<DirectItemInput> directItems,
            String province,
            String shippingMethod,       // STANDARD, EXPRESS
            String voucherCode,
            String shippingVoucherCode,
            Long pointsToUse
    ) {}

    public record ShippingOption(
            String method,
            String label,
            String eta,
            BigDecimal fee,
            List<String> carriers
    ) {}

    public record CheckoutLinePreview(
            Long variantId,
            Long productId,
            String productName,
            String productSlug,
            String productImage,
            String sku,
            String variantSummary,
            Boolean preorder,
            LocalDate expectedReleaseDate,
            int quantity,
            int availableStock,
            BigDecimal regularPrice,
            BigDecimal unitPrice,
            boolean flashSaleApplied,
            BigDecimal lineTotal
    ) {}

    public record CheckoutPreviewResponse(
            List<CheckoutLinePreview> items,
            List<ShippingOption> availableShippingOptions,
            String selectedShippingMethod,
            BigDecimal subtotal,
            String appliedVoucherCode,
            BigDecimal voucherDiscount,
            String appliedShippingVoucherCode,
            BigDecimal shippingFee,
            BigDecimal shippingDiscount,
            Long maxUsablePoints,
            Long pointsApplied,
            BigDecimal pointDiscount,
            BigDecimal grandTotal,
            boolean codAllowed,
            String codDisabledReason,
            boolean preorderOrder,
            boolean mixedPreorderWarning,
            LocalDate expectedShipDate,
            Long userPointBalance
    ) {}

    public record PlaceOrderRequest(
            List<DirectItemInput> directItems,
            Long addressId,
            String receiverName,
            @Pattern(regexp = "^$|^(03|05|07|08|09)[0-9]{8}$", message = "Số điện thoại Việt Nam phải gồm 10 chữ số hợp lệ")
            String receiverPhone,
            String shippingProvince,
            String shippingAddressFull,
            String customerNote,
            @NotBlank String paymentMethod,   // COD, VIETQR, MOMO
            @NotBlank String shippingMethod,  // STANDARD, EXPRESS
            String shippingCarrier,
            String voucherCode,
            String shippingVoucherCode,
            Long pointsToUse,
            String otpCode
    ) {}

    public record CancelOrderRequest(@NotBlank(message = "Vui lòng nhập lý do hủy đơn") String reason) {}

    public record PackingChecklistRequest(
            boolean sleeveProtected,
            boolean toploaderProtected,
            boolean cardboardSandwiched,
            boolean bubbleWrapped,
            boolean tamperSealApplied,
            String packingProofUrl,
            String note
    ) {}

    public record ShipOrderRequest(
            @NotBlank String shippingCarrier,
            @NotBlank String trackingCode,
            String note
    ) {}

    public record PaymentInfoResponse(
            String provider,
            String status,
            BigDecimal amount,
            String bankId,
            String accountNo,
            String accountName,
            String transferContent,
            String qrUrl,
            LocalDateTime expiresAt,
            LocalDateTime paidAt
    ) {}

    public record OrderItemResponse(
            Long id,
            Long productId,
            Long variantId,
            String productName,
            String productSlug,
            String productImage,
            String variantSummary,
            String sku,
            Integer quantity,
            BigDecimal unitPrice,
            BigDecimal lineTotal
    ) {}

    public record StatusHistoryResponse(
            String fromStatus,
            String toStatus,
            String note,
            String changedBy,
            LocalDateTime createdAt
    ) {}

    public record OrderResponse(
            Long id,
            String orderCode,
            Long userId,
            String customerEmail,
            OrderStatus status,
            String paymentMethod,
            String paymentStatus,
            String shippingMethod,
            String shippingCarrier,
            String trackingCode,
            String receiverName,
            String receiverPhone,
            String shippingProvince,
            String shippingAddressFull,
            String customerNote,
            BigDecimal subtotal,
            String voucherCode,
            BigDecimal voucherDiscount,
            String shippingVoucherCode,
            BigDecimal shippingFee,
            BigDecimal shippingDiscount,
            Long pointsUsed,
            BigDecimal pointDiscount,
            BigDecimal grandTotal,
            Boolean preorder,
            LocalDate expectedShipDate,
            PackingChecklistRequest packingChecklist,
            String packingProofUrl,
            String cancelReason,
            LocalDateTime paymentExpiresAt,
            LocalDateTime confirmedAt,
            LocalDateTime shippedAt,
            LocalDateTime deliveredAt,
            LocalDateTime completedAt,
            LocalDateTime createdAt,
            List<OrderItemResponse> items,
            List<StatusHistoryResponse> histories,
            PaymentInfoResponse paymentInfo
    ) {}

    public record PaymentWebhookRequest(
            @NotBlank String orderCode,
            @NotBlank String externalTxId,
            @NotBlank String idempotencyKey,
            BigDecimal amount,
            boolean success,
            String rawPayload
    ) {}

    public record SimulatePaymentRequest(boolean success, String otpCode) {}
}
