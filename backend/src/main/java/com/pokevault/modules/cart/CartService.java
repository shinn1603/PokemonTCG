package com.pokevault.modules.cart;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.order.OrderRepository;
import com.pokevault.modules.promotion.FlashSaleItem;
import com.pokevault.modules.promotion.PromotionService;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class CartService {

    private final CartRepository cartRepository;
    private final UserRepository userRepository;
    private final ProductVariantRepository variantRepository;
    private final PromotionService promotionService;
    private final OrderRepository orderRepository;

    public CartService(CartRepository cartRepository,
                       UserRepository userRepository,
                       ProductVariantRepository variantRepository,
                       PromotionService promotionService,
                       OrderRepository orderRepository) {
        this.cartRepository = cartRepository;
        this.userRepository = userRepository;
        this.variantRepository = variantRepository;
        this.promotionService = promotionService;
        this.orderRepository = orderRepository;
    }

    public record AddCartItemRequest(@NotNull Long variantId, @NotNull @Min(1) Integer quantity) {}
    public record UpdateCartItemRequest(@NotNull @Min(1) Integer quantity) {}

    public record CartItemResponse(
            Long id,
            Long variantId,
            Long productId,
            String productSlug,
            String productName,
            String productImage,
            String sku,
            String variantSummary,
            Boolean preorder,
            LocalDate expectedReleaseDate,
            Integer quantity,
            Integer availableStock,
            Integer maxAllowedQty,
            Integer flashSaleMaxPerUser,
            BigDecimal regularPrice,
            BigDecimal effectivePrice,
            boolean flashSaleActive,
            Long flashSaleItemId,
            BigDecimal lineTotal,
            boolean stockWarning
    ) {}

    public record CartResponse(
            List<CartItemResponse> items,
            int totalQuantity,
            BigDecimal subtotal,
            boolean hasPreorderItems,
            boolean hasMixedPreorderAndInStock,
            String preorderNotice
    ) {}

    @Transactional
    public CartResponse getCart(Long userId) {
        Cart cart = getOrCreateCart(userId);
        return mapCart(cart);
    }

    @Transactional
    public CartResponse addItem(Long userId, AddCartItemRequest req) {
        Cart cart = getOrCreateCart(userId);
        ProductVariant variant = variantRepository.findById(req.variantId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm"));
        if (!Boolean.TRUE.equals(variant.getActive()) || !Boolean.TRUE.equals(variant.getProduct().getActive())) {
            throw new BusinessException("Sản phẩm hiện không khả dụng");
        }
        Optional<CartItem> existingOpt = cart.getItems().stream()
                .filter(i -> i.getVariant().getId().equals(variant.getId()))
                .findFirst();

        int newQty = existingOpt.map(CartItem::getQuantity).orElse(0) + req.quantity();
        if (newQty > variant.getAvailableStock()) {
            throw new BusinessException("Số lượng vượt quá tồn kho hiện có (" + variant.getAvailableStock() + ")");
        }
        enforceFlashSaleCartLimit(userId, variant.getId(), newQty);

        if (existingOpt.isPresent()) {
            existingOpt.get().setQuantity(newQty);
        } else {
            CartItem item = new CartItem();
            item.setCart(cart);
            item.setVariant(variant);
            item.setQuantity(req.quantity());
            cart.getItems().add(item);
        }
        cartRepository.save(cart);
        return mapCart(cart);
    }

    @Transactional
    public CartResponse updateItem(Long userId, Long itemId, UpdateCartItemRequest req) {
        Cart cart = getOrCreateCart(userId);
        CartItem item = cart.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy sản phẩm trong giỏ hàng"));
        if (!Boolean.TRUE.equals(item.getVariant().getActive()) || !Boolean.TRUE.equals(item.getVariant().getProduct().getActive())) {
            throw new BusinessException("Sản phẩm hiện đã ngừng kinh doanh, vui lòng xóa khỏi giỏ hàng");
        }
        if (req.quantity() > item.getVariant().getAvailableStock()) {
            throw new BusinessException("Số lượng vượt quá tồn kho hiện có (" + item.getVariant().getAvailableStock() + ")");
        }
        enforceFlashSaleCartLimit(userId, item.getVariant().getId(), req.quantity());
        item.setQuantity(req.quantity());
        cartRepository.save(cart);
        return mapCart(cart);
    }

    @Transactional
    public CartResponse removeItem(Long userId, Long itemId) {
        Cart cart = getOrCreateCart(userId);
        cart.getItems().removeIf(i -> i.getId().equals(itemId));
        cartRepository.save(cart);
        return mapCart(cart);
    }

    @Transactional
    public void clearCart(Long userId) {
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            cart.getItems().clear();
            cartRepository.save(cart);
        });
    }

    @Transactional
    public void removePurchasedVariants(Long userId, List<Long> variantIds) {
        if (variantIds == null || variantIds.isEmpty()) return;
        cartRepository.findByUserId(userId).ifPresent(cart -> {
            boolean removed = cart.getItems().removeIf(i -> variantIds.contains(i.getVariant().getId()));
            if (removed) {
                cartRepository.save(cart);
            }
        });
    }

    @Transactional
    public Cart getOrCreateCart(Long userId) {
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
            Cart c = new Cart();
            c.setUser(user);
            return cartRepository.save(c);
        });
    }

    private CartResponse mapCart(Cart cart) {
        List<CartItemResponse> responses = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        int totalQty = 0;
        boolean hasPreorder = false;
        boolean hasInStock = false;

        for (CartItem ci : cart.getItems()) {
            ProductVariant v = ci.getVariant();
            Product p = v.getProduct();
            Optional<FlashSaleItem> fsOpt = promotionService.findActiveFlashSaleForVariant(v.getId());
            BigDecimal effectivePrice = fsOpt.map(FlashSaleItem::getSalePrice).orElse(v.getPrice());
            BigDecimal lineTotal = effectivePrice.multiply(BigDecimal.valueOf(ci.getQuantity()));

            if (Boolean.TRUE.equals(p.getPreorder())) hasPreorder = true;
            else hasInStock = true;

            subtotal = subtotal.add(lineTotal);
            totalQty += ci.getQuantity();

            boolean inactive = !Boolean.TRUE.equals(v.getActive()) || !Boolean.TRUE.equals(p.getActive());
            int maxAllowed = inactive ? 0 : v.getAvailableStock();
            Integer fsMaxPerUser = null;
            if (!inactive && fsOpt.isPresent()) {
                FlashSaleItem fs = fsOpt.get();
                fsMaxPerUser = fs.getMaxPerUser();
                long alreadyBought = orderRepository.sumUserBoughtFlashSaleQty(cart.getUser().getId(), fs.getId());
                long userRemaining = Math.max(0L, Math.min(fs.getRemainingQuota(), fs.getMaxPerUser() - alreadyBought));
                maxAllowed = (int) Math.min(maxAllowed, userRemaining);
            }
            responses.add(new CartItemResponse(
                    ci.getId(), v.getId(), p.getId(), p.getSlug(), p.getName(), p.getBaseImageUrl(),
                    v.getSku(), v.buildSummaryLabel(), p.getPreorder(), p.getExpectedReleaseDate(),
                    ci.getQuantity(), inactive ? 0 : v.getAvailableStock(), maxAllowed, fsMaxPerUser,
                    v.getPrice(), effectivePrice,
                    fsOpt.isPresent(), fsOpt.map(FlashSaleItem::getId).orElse(null),
                    lineTotal, inactive || ci.getQuantity() > maxAllowed
            ));
        }

        boolean mixed = hasPreorder && hasInStock;
        String notice = mixed
                ? "Giỏ hàng đang có cả hàng có sẵn và hàng Pre-order. Hệ thống khuyến nghị tách riêng đơn để nhận hàng có sẵn sớm hơn."
                : (hasPreorder ? "Đơn hàng có sản phẩm Pre-order sẽ được giao theo ngày phát hành dự kiến của Set." : null);

        return new CartResponse(responses, totalQty, subtotal, hasPreorder, mixed, notice);
    }

    private void enforceFlashSaleCartLimit(Long userId, Long variantId, int targetQty) {
        promotionService.findActiveFlashSaleForVariant(variantId).ifPresent(fs -> {
            long alreadyBought = orderRepository.sumUserBoughtFlashSaleQty(userId, fs.getId());
            long maxForUser = Math.max(0L, Math.min(fs.getRemainingQuota(), fs.getMaxPerUser() - alreadyBought));
            if (targetQty > maxForUser) {
                throw new BusinessException(
                        "Sản phẩm Flash Sale chỉ cho phép mua tối đa " + fs.getMaxPerUser()
                                + " suất/tài khoản (còn được mua: " + maxForUser + " suất)");
            }
        });
    }
}
