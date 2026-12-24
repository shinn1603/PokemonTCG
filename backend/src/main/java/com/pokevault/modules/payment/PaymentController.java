package com.pokevault.modules.payment;

import com.pokevault.common.ApiResponse;
import com.pokevault.common.BusinessException;
import com.pokevault.config.AppProperties;
import com.pokevault.config.CustomUserDetails;
import com.pokevault.modules.auth.RoleName;
import com.pokevault.modules.order.OrderDtos;
import com.pokevault.modules.order.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {

    private final OrderService orderService;
    private final AppProperties appProperties;

    public PaymentController(OrderService orderService, AppProperties appProperties) {
        this.orderService = orderService;
        this.appProperties = appProperties;
    }

    @PostMapping("/webhook/{provider}")
    public ApiResponse<OrderDtos.OrderResponse> paymentWebhook(
            @PathVariable String provider,
            @RequestHeader(value = "X-Webhook-Secret", required = false) String secret,
            @Valid @RequestBody OrderDtos.PaymentWebhookRequest req) {
        if (!appProperties.getVietqr().getWebhookSecret().equals(secret)) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Chữ ký Webhook không hợp lệ");
        }
        return ApiResponse.ok("Đã xử lý webhook thanh toán", orderService.handlePaymentWebhook(provider.toUpperCase(), req));
    }

    @PostMapping("/{orderCode}/simulate")
    public ApiResponse<OrderDtos.OrderResponse> simulatePayment(
            @PathVariable String orderCode,
            @RequestBody OrderDtos.SimulatePaymentRequest req,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        if (!appProperties.getBusiness().isAllowPaymentSimulate()) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Chức năng giả lập thanh toán bị tắt ở môi trường production");
        }
        if (currentUser == null) {
            throw new BusinessException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        }
        orderService.verifyPaymentSimulateAccess(orderCode, currentUser.getId(), currentUser.getRole() == RoleName.ADMIN);
        String txId = "SIM-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        OrderDtos.PaymentWebhookRequest hook = new OrderDtos.PaymentWebhookRequest(
                orderCode, txId, "IDEM-" + orderCode + "-" + (req.success() ? "OK" : txId),
                null, req.success(), "{\"simulated\":true}"
        );
        return ApiResponse.ok(
                req.success() ? "Giả lập thanh toán thành công!" : "Giả lập thanh toán thất bại",
                orderService.handlePaymentWebhook("VIETQR", hook)
        );
    }
}
