package com.pokevault.modules.cart;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public ApiResponse<CartService.CartResponse> getCart(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(cartService.getCart(user.getId()));
    }

    @PostMapping("/items")
    public ApiResponse<CartService.CartResponse> addItem(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody CartService.AddCartItemRequest req) {
        return ApiResponse.ok("Đã thêm sản phẩm vào giỏ hàng", cartService.addItem(user.getId(), req));
    }

    @PutMapping("/items/{itemId}")
    public ApiResponse<CartService.CartResponse> updateItem(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long itemId,
            @Valid @RequestBody CartService.UpdateCartItemRequest req) {
        return ApiResponse.ok("Đã cập nhật số lượng", cartService.updateItem(user.getId(), itemId, req));
    }

    @DeleteMapping("/items/{itemId}")
    public ApiResponse<CartService.CartResponse> removeItem(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long itemId) {
        return ApiResponse.ok("Đã xóa sản phẩm khỏi giỏ hàng", cartService.removeItem(user.getId(), itemId));
    }

    @DeleteMapping
    public ApiResponse<CartService.CartResponse> clearCart(@AuthenticationPrincipal CustomUserDetails user) {
        cartService.clearCart(user.getId());
        return ApiResponse.ok("Đã xóa toàn bộ giỏ hàng", cartService.getCart(user.getId()));
    }
}
