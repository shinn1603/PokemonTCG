package com.pokevault.modules.aftersales;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class AftersalesController {

    private final AftersalesService aftersalesService;

    public AftersalesController(AftersalesService aftersalesService) {
        this.aftersalesService = aftersalesService;
    }

    @PostMapping("/api/v1/returns")
    public ApiResponse<AftersalesService.ReturnRequestResponse> submitReturn(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AftersalesService.CreateReturnRequest req) {
        return ApiResponse.ok("Đã gửi yêu cầu đổi trả/hoàn tiền", aftersalesService.submitReturnRequest(user.getId(), req));
    }

    @GetMapping("/api/v1/returns/my")
    public ApiResponse<List<AftersalesService.ReturnRequestResponse>> myReturns(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(aftersalesService.listMyReturns(user.getId()));
    }

    @GetMapping("/api/v1/admin/returns")
    public ApiResponse<List<AftersalesService.ReturnRequestResponse>> adminListReturns() {
        return ApiResponse.ok(aftersalesService.listAllReturns());
    }

    @PostMapping("/api/v1/admin/returns/{id}/process")
    public ApiResponse<AftersalesService.ReturnRequestResponse> adminProcessReturn(
            @PathVariable Long id,
            @Valid @RequestBody AftersalesService.ProcessReturnRequest req,
            @AuthenticationPrincipal CustomUserDetails staff) {
        return ApiResponse.ok("Đã cập nhật yêu cầu đổi trả", aftersalesService.processReturnRequest(id, req, staff.getEmail()));
    }

    @GetMapping("/api/v1/reviews/product/{productId}")
    public ApiResponse<List<AftersalesService.ReviewResponse>> productReviews(@PathVariable Long productId) {
        return ApiResponse.ok(aftersalesService.listProductReviews(productId));
    }

    @GetMapping("/api/v1/reviews/my")
    public ApiResponse<List<AftersalesService.ReviewResponse>> myReviews(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(aftersalesService.listMyReviews(user.getId()));
    }

    @PostMapping("/api/v1/reviews")
    public ApiResponse<AftersalesService.ReviewResponse> submitReview(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AftersalesService.CreateReviewRequest req) {
        return ApiResponse.ok("Đánh giá thành công và đã cộng PokéPoint!", aftersalesService.submitReview(user.getId(), req));
    }

    @GetMapping("/api/v1/admin/reviews")
    public ApiResponse<List<AftersalesService.AdminReviewResponse>> adminListReviews() {
        return ApiResponse.ok(aftersalesService.listAllReviewsForAdmin());
    }

    @PatchMapping("/api/v1/admin/reviews/{id}")
    public ApiResponse<AftersalesService.AdminReviewResponse> adminModerateReview(
            @PathVariable Long id,
            @Valid @RequestBody AftersalesService.ModerateReviewRequest req) {
        return ApiResponse.ok("Đã cập nhật trạng thái đánh giá", aftersalesService.moderateReview(id, req.status()));
    }
}
