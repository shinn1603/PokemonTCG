package com.pokevault.modules.order;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/orders")
public class AdminOrderController {

    private final OrderService orderService;

    public AdminOrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    public ApiResponse<List<OrderDtos.OrderResponse>> list(@RequestParam(required = false) OrderStatus status) {
        return ApiResponse.ok(orderService.listAdminOrders(status));
    }

    @PostMapping("/{id}/confirm")
    public ApiResponse<OrderDtos.OrderResponse> confirm(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã xác nhận đơn hàng", orderService.confirmOrder(id, staff.getEmail()));
    }

    @PostMapping("/{id}/pack")
    public ApiResponse<OrderDtos.OrderResponse> pack(
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.PackingChecklistRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã lưu checklist đóng gói TCG 4 lớp", orderService.packOrder(id, req, staff.getEmail()));
    }

    @PostMapping("/{id}/ship")
    public ApiResponse<OrderDtos.OrderResponse> ship(
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.ShipOrderRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã bàn giao vận chuyển", orderService.shipOrder(id, req, staff.getEmail()));
    }

    @PostMapping("/{id}/deliver")
    public ApiResponse<OrderDtos.OrderResponse> deliver(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã cập nhật giao hàng thành công", orderService.markDelivered(id, staff.getEmail()));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<OrderDtos.OrderResponse> cancel(
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.CancelOrderRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã hủy đơn hàng", orderService.adminCancelOrder(id, req.reason(), staff.getEmail()));
    }
}
