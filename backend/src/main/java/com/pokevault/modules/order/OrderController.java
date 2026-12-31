package com.pokevault.modules.order;

import com.pokevault.common.ApiResponse;
import com.pokevault.common.BusinessException;
import com.pokevault.config.CustomUserDetails;
import com.pokevault.modules.auth.RoleName;
import com.pokevault.modules.notification.OtpService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    private final OrderService orderService;
    private final InvoicePdfService invoicePdfService;

    public OrderController(OrderService orderService, InvoicePdfService invoicePdfService) {
        this.orderService = orderService;
        this.invoicePdfService = invoicePdfService;
    }

    @PostMapping("/preview")
    public ApiResponse<OrderDtos.CheckoutPreviewResponse> preview(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestBody OrderDtos.CheckoutPreviewRequest req) {
        return ApiResponse.ok(orderService.previewCheckout(user.getId(), req));
    }

    @PostMapping("/otp/send")
    public ApiResponse<OtpService.OtpSendResult> sendOrderOtp(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok("Đã gửi mã OTP xác thực đặt hàng tới email của bạn", orderService.sendOrderConfirmOtp(user.getId()));
    }

    @PostMapping
    public ApiResponse<OrderDtos.OrderResponse> placeOrder(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody OrderDtos.PlaceOrderRequest req) {
        if (req.otpCode() == null || req.otpCode().isBlank()) {
            throw new BusinessException("Vui lòng nhập mã OTP 6 số xác thực đặt hàng");
        }
        return ApiResponse.ok("Đặt hàng thành công", orderService.placeOrder(user.getId(), req));
    }

    @GetMapping("/my")
    public ApiResponse<List<OrderDtos.OrderResponse>> myOrders(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(orderService.listCustomerOrders(user.getId()));
    }

    @GetMapping("/{id}")
    public ApiResponse<OrderDtos.OrderResponse> detail(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        return ApiResponse.ok(orderService.getCustomerOrder(user.getId(), id));
    }

    @PostMapping("/{id}/cancel")
    public ApiResponse<OrderDtos.OrderResponse> cancel(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id,
            @Valid @RequestBody OrderDtos.CancelOrderRequest req) {
        return ApiResponse.ok("Đã hủy đơn hàng", orderService.cancelOrderByCustomer(user.getId(), id, req.reason()));
    }

    @PostMapping("/{id}/complete")
    public ApiResponse<OrderDtos.OrderResponse> complete(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        return ApiResponse.ok("Đã xác nhận nhận hàng và cộng PokéPoint!",
                orderService.completeOrder(id, user.getId(), user.getEmail()));
    }

    @GetMapping("/{id}/invoice.pdf")
    public ResponseEntity<byte[]> downloadInvoice(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id) {
        boolean isStaff = user.getRole() == RoleName.ADMIN || user.getRole() == RoleName.STAFF_WAREHOUSE;
        Order order = orderService.getOrderEntityForInvoice(user.getId(), isStaff, id);
        byte[] pdf = invoicePdfService.generateInvoicePdf(order);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=Invoice-" + order.getOrderCode() + ".pdf")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
