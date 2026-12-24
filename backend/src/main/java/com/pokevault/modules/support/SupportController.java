package com.pokevault.modules.support;

import com.pokevault.common.ApiResponse;
import com.pokevault.config.CustomUserDetails;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class SupportController {

    private final SupportService supportService;

    public SupportController(SupportService supportService) {
        this.supportService = supportService;
    }

    @PostMapping("/api/v1/support/chatbot")
    public ApiResponse<SupportService.ChatbotResponse> chatbot(@Valid @RequestBody SupportService.ChatbotRequest req) {
        return ApiResponse.ok(supportService.askAiAssistant(req.message()));
    }

    @GetMapping("/api/v1/support/room")
    public ApiResponse<SupportService.ChatRoomDto> myRoom(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(supportService.getOrCreateCustomerRoom(user.getId()));
    }

    @GetMapping("/api/v1/support/rooms/{roomId}/messages")
    public ApiResponse<List<SupportService.ChatMessageDto>> getMessages(
            @PathVariable Long roomId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.ok(supportService.getMessages(roomId, user.getId(), user.getRole()));
    }

    @PostMapping("/api/v1/support/rooms/{roomId}/messages")
    public ApiResponse<SupportService.ChatMessageDto> sendMessage(
            @PathVariable Long roomId,
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody SupportService.SendMessageRequest req) {
        return ApiResponse.ok(supportService.sendMessage(roomId, user.getId(), user.getRole(), req));
    }

    @GetMapping("/api/v1/admin/support/rooms")
    public ApiResponse<List<SupportService.ChatRoomDto>> staffRooms() {
        return ApiResponse.ok(supportService.listAllRoomsForStaff());
    }

    @PatchMapping("/api/v1/admin/support/rooms/{roomId}/status")
    public ApiResponse<SupportService.ChatRoomDto> updateRoomStatus(
            @PathVariable Long roomId,
            @Valid @RequestBody SupportService.UpdateRoomStatusRequest req) {
        return ApiResponse.ok("Đã cập nhật trạng thái hội thoại", supportService.toggleRoomStatus(roomId, req.status()));
    }
}
