package com.pokevault.modules.aftersales;

import com.pokevault.common.BusinessException;
import com.pokevault.common.JsonUtils;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.config.AppProperties;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.inventory.InventoryService;
import com.pokevault.modules.loyalty.LoyaltyService;
import com.pokevault.modules.order.*;
import com.pokevault.modules.payment.PaymentTransactionRepository;
import com.pokevault.modules.storefront.StorefrontConfigService;
import jakarta.validation.constraints.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class AftersalesService {

    private final ReturnRequestRepository returnRepository;
    private final ProductReviewRepository reviewRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final LoyaltyService loyaltyService;
    private final InventoryService inventoryService;
    private final PaymentTransactionRepository paymentTxRepository;
    private final StorefrontConfigService storefrontConfigService;

    public AftersalesService(ReturnRequestRepository returnRepository,
                             ProductReviewRepository reviewRepository,
                             OrderRepository orderRepository,
                             OrderItemRepository orderItemRepository,
                             ProductRepository productRepository,
                             UserRepository userRepository,
                             LoyaltyService loyaltyService,
                             InventoryService inventoryService,
                             PaymentTransactionRepository paymentTxRepository,
                             StorefrontConfigService storefrontConfigService) {
        this.returnRepository = returnRepository;
        this.reviewRepository = reviewRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.loyaltyService = loyaltyService;
        this.inventoryService = inventoryService;
        this.paymentTxRepository = paymentTxRepository;
        this.storefrontConfigService = storefrontConfigService;
    }

    public record CreateReturnRequest(
            @NotNull Long orderId,
            @NotBlank String reasonCode,
            @NotBlank String description,
            @NotEmpty(message = "Bắt buộc cung cấp ít nhất 1 ảnh/video mở hộp (unbox) làm minh chứng")
            List<String> evidenceUrls,
            @NotBlank String refundMethod, // POKE_POINT, BANK_TRANSFER
            String bankName,
            String bankAccountNo,
            String bankAccountHolder
    ) {}

    public record ProcessReturnRequest(
            @NotBlank String action, // APPROVE, REJECT, REFUND
            String adminNote,
            String refundTxRef,
            boolean restockItems
    ) {}

    public record ReturnRequestResponse(
            Long id, Long orderId, String orderCode, Long userId, String customerEmail,
            String reasonCode, String description, List<String> evidenceUrls,
            String refundMethod, String bankName, String bankAccountNo, String bankAccountHolder,
            BigDecimal refundAmount, String refundTxRef, String status,
            String adminNote, String processedBy, LocalDateTime createdAt, LocalDateTime updatedAt
    ) {}

    public record CreateReviewRequest(
            @NotNull Long orderItemId,
            @NotNull @Min(1) @Max(5) Integer rating,
            @NotBlank @Size(min = 10, message = "Nội dung đánh giá tối thiểu 10 ký tự") String content,
            List<String> imageUrls,
            String videoUrl
    ) {}

    public record ReviewResponse(
            Long id, Long productId, Long orderItemId, String userName, String userAvatar,
            Integer rating, String content, List<String> imageUrls, String videoUrl,
            Long pointsAwarded, LocalDateTime createdAt
    ) {}

    public record AdminReviewResponse(
            Long id, Long productId, String productName, Long orderItemId,
            String userName, String userEmail, Integer rating, String content,
            List<String> imageUrls, String videoUrl, Long pointsAwarded,
            String status, LocalDateTime createdAt
    ) {}

    public record ModerateReviewRequest(@NotBlank String status) {}

    @Transactional
    public ReturnRequestResponse submitReturnRequest(Long userId, CreateReturnRequest req) {
        Order order = orderRepository.findByIdAndUserId(req.orderId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng"));

        if (order.getStatus() != OrderStatus.DELIVERED) {
            throw new BusinessException("Chỉ đơn hàng ở trạng thái Đã giao (DELIVERED) mới được gửi yêu cầu đổi trả");
        }
        int windowDays = storefrontConfigService.getReturnWindowDays();
        if (order.getDeliveredAt() != null && order.getDeliveredAt().plusDays(windowDays).isBefore(LocalDateTime.now())) {
            throw new BusinessException("Đã quá thời hạn " + windowDays + " ngày đổi trả kể từ khi giao hàng");
        }
        if (returnRepository.existsByOrderIdAndStatusIn(order.getId(), List.of("PENDING", "APPROVED", "REFUNDED"))) {
            throw new BusinessException("Đơn hàng này đã có yêu cầu đổi trả đang xử lý hoặc đã hoàn tất");
        }

        String method = req.refundMethod().trim().toUpperCase();
        if ("BANK_TRANSFER".equals(method) &&
                (req.bankName() == null || req.bankName().isBlank()
                        || req.bankAccountNo() == null || req.bankAccountNo().isBlank()
                        || req.bankAccountHolder() == null || req.bankAccountHolder().isBlank())) {
            throw new BusinessException("Vui lòng nhập đầy đủ Tên ngân hàng, Số tài khoản và Chủ tài khoản để nhận hoàn tiền");
        }

        User user = userRepository.findById(userId).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy user"));

        ReturnRequest rr = new ReturnRequest();
        rr.setOrder(order);
        rr.setUser(user);
        rr.setReasonCode(req.reasonCode().trim().toUpperCase());
        rr.setDescription(req.description().trim());
        rr.setEvidenceUrlsJson(JsonUtils.toJson(req.evidenceUrls()));
        rr.setRefundMethod(method);
        rr.setBankName(req.bankName());
        rr.setBankAccountNo(req.bankAccountNo());
        rr.setBankAccountHolder(req.bankAccountHolder());
        rr.setRefundAmount(order.getGrandTotal());
        rr.setStatus("PENDING");

        OrderStatus prev = order.getStatus();
        order.setStatus(OrderStatus.RETURN_REQUESTED);
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setFromStatus(prev.name());
        h.setToStatus(OrderStatus.RETURN_REQUESTED.name());
        h.setNote("Khách hàng gửi yêu cầu đổi trả/hoàn tiền (" + rr.getReasonCode() + ")");
        h.setChangedBy(user.getEmail());
        order.getStatusHistories().add(h);
        orderRepository.save(order);

        return toReturnResponse(returnRepository.save(rr));
    }

    @Transactional
    public ReturnRequestResponse processReturnRequest(Long requestId, ProcessReturnRequest req, String staffEmail) {
        ReturnRequest rr = returnRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu đổi trả #" + requestId));
        Order order = rr.getOrder();
        String action = req.action().trim().toUpperCase();

        switch (action) {
            case "APPROVE" -> {
                if (!"PENDING".equals(rr.getStatus())) {
                    throw new BusinessException("Chỉ có thể duyệt yêu cầu đang ở trạng thái PENDING");
                }
                rr.setStatus("APPROVED");
                rr.setAdminNote(req.adminNote());
                rr.setProcessedBy(staffEmail);
                transitionOrder(order, OrderStatus.RETURN_APPROVED, "CSKH đã duyệt yêu cầu đổi trả: " + req.adminNote(), staffEmail);
            }
            case "REJECT" -> {
                if (!"PENDING".equals(rr.getStatus())) {
                    throw new BusinessException("Chỉ có thể từ chối yêu cầu đang ở trạng thái PENDING");
                }
                rr.setStatus("REJECTED");
                rr.setAdminNote(req.adminNote());
                rr.setProcessedBy(staffEmail);
                transitionOrder(order, OrderStatus.RETURN_REJECTED, "Từ chối đổi trả: " + req.adminNote(), staffEmail);
            }
            case "REFUND" -> {
                if (!"APPROVED".equals(rr.getStatus()) && !"PENDING".equals(rr.getStatus())) {
                    throw new BusinessException("Yêu cầu không hợp lệ để hoàn tiền");
                }
                if (!"PAID".equalsIgnoreCase(order.getPaymentStatus())) {
                    throw new BusinessException("Đơn hàng chưa ghi nhận thanh toán, không thể thực hiện hoàn tiền");
                }
                if ("POKE_POINT".equals(rr.getRefundMethod())) {
                    loyaltyService.creditPoints(rr.getUser().getId(), rr.getRefundAmount().longValue(),
                            "EARN_REFUND", "RETURN", order.getOrderCode(),
                            "Hoàn tiền đơn " + order.getOrderCode() + " vào ví PokéPoint");
                    rr.setRefundTxRef("POKEPOINT-" + order.getOrderCode());
                } else {
                    if (req.refundTxRef() == null || req.refundTxRef().isBlank()) {
                        throw new BusinessException("Vui lòng nhập mã giao dịch chuyển khoản hoàn tiền");
                    }
                    rr.setRefundTxRef(req.refundTxRef().trim());
                }
                if (order.getPointsUsed() != null && order.getPointsUsed() > 0) {
                    loyaltyService.creditPoints(rr.getUser().getId(), order.getPointsUsed(),
                            "ROLLBACK_ORDER", "RETURN", order.getOrderCode(),
                            "Hoàn lại PokéPoint đã sử dụng cho đơn đổi trả " + order.getOrderCode());
                }
                if (req.restockItems()) {
                    for (OrderItem oi : order.getItems()) {
                        inventoryService.restoreStock(order.getOrderCode(), oi.getVariantId(), oi.getQuantity(),
                                "RETURN_RESTOCK", "Nhập lại kho sau khi nhận hàng hoàn " + order.getOrderCode(), staffEmail);
                    }
                }
                for (OrderItem oi : order.getItems()) {
                    productRepository.findById(oi.getProductId()).ifPresent(p -> {
                        p.setSoldCount(Math.max(0, p.getSoldCount() - oi.getQuantity()));
                        productRepository.save(p);
                    });
                }
                paymentTxRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId()).ifPresent(tx -> {
                    tx.setStatus("REFUNDED");
                    paymentTxRepository.save(tx);
                });
                rr.setStatus("REFUNDED");
                rr.setAdminNote(req.adminNote());
                rr.setProcessedBy(staffEmail);
                order.setPaymentStatus("REFUNDED");
                if (order.getStatus() == OrderStatus.RETURN_REQUESTED) {
                    transitionOrder(order, OrderStatus.RETURN_APPROVED, "Duyệt nhanh & tiến hành hoàn tiền", staffEmail);
                }
                transitionOrder(order, OrderStatus.REFUNDED,
                        "Đã hoàn " + rr.getRefundAmount().longValue() + "đ qua " + rr.getRefundMethod() + " (Ref: " + rr.getRefundTxRef() + ")", staffEmail);
            }
            default -> throw new BusinessException("Hành động không hợp lệ: " + action);
        }

        orderRepository.save(order);
        return toReturnResponse(returnRepository.save(rr));
    }

    @Transactional(readOnly = true)
    public List<ReturnRequestResponse> listMyReturns(Long userId) {
        return returnRepository.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toReturnResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReturnRequestResponse> listAllReturns() {
        return returnRepository.findAllByOrderByCreatedAtDesc().stream().map(this::toReturnResponse).toList();
    }

    // ================= VERIFIED REVIEWS =================

    @Transactional
    public ReviewResponse submitReview(Long userId, CreateReviewRequest req) {
        OrderItem item = orderItemRepository.findByIdAndOrderUserId(req.orderItemId(), userId)
                .orElseThrow(() -> new BusinessException("Bạn chỉ có thể đánh giá sản phẩm thuộc đơn hàng bạn đã mua"));

        OrderStatus st = item.getOrder().getStatus();
        if (st != OrderStatus.DELIVERED && st != OrderStatus.COMPLETED && st != OrderStatus.RETURN_REJECTED) {
            throw new BusinessException("Chỉ được đánh giá sau khi đơn hàng đã giao thành công");
        }
        if (reviewRepository.existsByOrderItemId(item.getId())) {
            throw new BusinessException("Bạn đã đánh giá sản phẩm này trong đơn hàng rồi");
        }

        Product product = productRepository.findById(item.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy user"));

        long reward = storefrontConfigService.getReviewBasePoints();
        boolean hasImages = req.imageUrls() != null && !req.imageUrls().isEmpty();
        boolean hasVideo = req.videoUrl() != null && !req.videoUrl().isBlank();
        if (hasImages) reward += storefrontConfigService.getReviewImageBonusPoints();
        if (hasVideo) reward += storefrontConfigService.getReviewVideoBonusPoints();

        ProductReview review = new ProductReview();
        review.setProduct(product);
        review.setOrderItemId(item.getId());
        review.setUser(user);
        review.setRating(req.rating());
        review.setContent(req.content().trim());
        review.setImageUrlsJson(hasImages ? JsonUtils.toJson(req.imageUrls()) : null);
        review.setVideoUrl(hasVideo ? req.videoUrl().trim() : null);
        review.setPointsAwarded(reward);
        review.setStatus("APPROVED");
        review = reviewRepository.save(review);

        loyaltyService.creditPoints(userId, reward, "EARN_REVIEW", "REVIEW", review.getId().toString(),
                "Thưởng đánh giá sản phẩm " + product.getName() + (hasImages ? " (+ảnh)" : "") + (hasVideo ? " (+video)" : ""));

        recalculateProductRating(product);
        return toReviewResponse(review);
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> listProductReviews(Long productId) {
        return reviewRepository.findByProductIdAndStatusOrderByCreatedAtDesc(productId, "APPROVED")
                .stream().map(this::toReviewResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> listMyReviews(Long userId) {
        return reviewRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(this::toReviewResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<AdminReviewResponse> listAllReviewsForAdmin() {
        return reviewRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(r -> new AdminReviewResponse(
                        r.getId(), r.getProduct().getId(), r.getProduct().getName(),
                        r.getOrderItemId(), r.getUser().getFullName(), r.getUser().getEmail(),
                        r.getRating(), r.getContent(), JsonUtils.fromJsonList(r.getImageUrlsJson()),
                        r.getVideoUrl(), r.getPointsAwarded(), r.getStatus(), r.getCreatedAt()
                )).toList();
    }

    @Transactional
    public AdminReviewResponse moderateReview(Long reviewId, String status) {
        String normalized = status != null ? status.trim().toUpperCase() : "";
        if (!"APPROVED".equals(normalized) && !"HIDDEN".equals(normalized)) {
            throw new BusinessException("Trạng thái kiểm duyệt phải là APPROVED hoặc HIDDEN");
        }
        ProductReview r = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đánh giá #" + reviewId));
        r.setStatus(normalized);
        r = reviewRepository.save(r);
        recalculateProductRating(r.getProduct());
        return new AdminReviewResponse(
                r.getId(), r.getProduct().getId(), r.getProduct().getName(),
                r.getOrderItemId(), r.getUser().getFullName(), r.getUser().getEmail(),
                r.getRating(), r.getContent(), JsonUtils.fromJsonList(r.getImageUrlsJson()),
                r.getVideoUrl(), r.getPointsAwarded(), r.getStatus(), r.getCreatedAt()
        );
    }

    private void recalculateProductRating(Product product) {
        List<ProductReview> approved = reviewRepository.findByProductIdAndStatusOrderByCreatedAtDesc(product.getId(), "APPROVED");
        if (approved.isEmpty()) {
            product.setRatingAvg(BigDecimal.ZERO);
            product.setReviewCount(0);
        } else {
            double avg = approved.stream().mapToInt(ProductReview::getRating).average().orElse(0.0);
            product.setRatingAvg(BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP));
            product.setReviewCount(approved.size());
        }
        productRepository.save(product);
    }

    private void transitionOrder(Order order, OrderStatus next, String note, String actor) {
        OrderStatus prev = order.getStatus();
        order.setStatus(next);
        OrderStatusHistory h = new OrderStatusHistory();
        h.setOrder(order);
        h.setFromStatus(prev.name());
        h.setToStatus(next.name());
        h.setNote(note);
        h.setChangedBy(actor);
        order.getStatusHistories().add(h);
    }

    private ReturnRequestResponse toReturnResponse(ReturnRequest r) {
        return new ReturnRequestResponse(
                r.getId(), r.getOrder().getId(), r.getOrder().getOrderCode(), r.getUser().getId(), r.getUser().getEmail(),
                r.getReasonCode(), r.getDescription(), JsonUtils.fromJsonList(r.getEvidenceUrlsJson()),
                r.getRefundMethod(), r.getBankName(), r.getBankAccountNo(), r.getBankAccountHolder(),
                r.getRefundAmount(), r.getRefundTxRef(), r.getStatus(), r.getAdminNote(), r.getProcessedBy(),
                r.getCreatedAt(), r.getUpdatedAt()
        );
    }

    private ReviewResponse toReviewResponse(ProductReview r) {
        return new ReviewResponse(
                r.getId(), r.getProduct().getId(), r.getOrderItemId(),
                r.getUser().getFullName(), r.getUser().getAvatarUrl(),
                r.getRating(), r.getContent(), JsonUtils.fromJsonList(r.getImageUrlsJson()),
                r.getVideoUrl(), r.getPointsAwarded(), r.getCreatedAt()
        );
    }
}
