package com.pokevault.modules.support;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.RoleName;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.CatalogDtos;
import com.pokevault.modules.catalog.CatalogService;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.catalog.ProductType;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

interface ChatRoomRepository extends JpaRepository<ChatRoom, Long> {
    Optional<ChatRoom> findFirstByCustomerIdAndStatusOrderByLastMessageAtDesc(Long customerId, String status);
    List<ChatRoom> findAllByOrderByLastMessageAtDesc();
}

interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByRoomIdOrderByCreatedAtAsc(Long roomId);
}

@Service
public class SupportService {

    private final ChatRoomRepository roomRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CatalogService catalogService;
    private final SimpMessagingTemplate messagingTemplate;

    public SupportService(ChatRoomRepository roomRepository,
                          ChatMessageRepository messageRepository,
                          UserRepository userRepository,
                          ProductRepository productRepository,
                          CatalogService catalogService,
                          SimpMessagingTemplate messagingTemplate) {
        this.roomRepository = roomRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.catalogService = catalogService;
        this.messagingTemplate = messagingTemplate;
    }

    public record ChatRoomDto(Long id, Long customerId, String customerName, String customerEmail,
                              String subject, String status, LocalDateTime lastMessageAt) {}

    public record ChatMessageDto(Long id, Long roomId, Long senderId, String senderName,
                                 String senderRole, String content, String imageUrl, LocalDateTime createdAt) {}

    public record SendMessageRequest(@NotBlank String content, String imageUrl) {}

    public record ChatbotRequest(@NotBlank String message) {}

    public record ChatbotResponse(
            String reply,
            List<CatalogDtos.ProductSummaryResponse> suggestedProducts,
            boolean escalateToHuman
    ) {}

    @Transactional
    public ChatRoomDto getOrCreateCustomerRoom(Long customerId) {
        ChatRoom room = roomRepository.findFirstByCustomerIdAndStatusOrderByLastMessageAtDesc(customerId, "OPEN")
                .orElseGet(() -> {
                    User customer = userRepository.findById(customerId)
                            .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy user"));
                    ChatRoom r = new ChatRoom();
                    r.setCustomer(customer);
                    r.setSubject("Tư vấn & CSKH Pokémon TCG");
                    r.setStatus("OPEN");
                    r.setLastMessageAt(LocalDateTime.now());
                    return roomRepository.save(r);
                });
        return toRoomDto(room);
    }

    @Transactional(readOnly = true)
    public List<ChatRoomDto> listAllRoomsForStaff() {
        return roomRepository.findAllByOrderByLastMessageAtDesc().stream().map(this::toRoomDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageDto> getMessages(Long roomId, Long requesterId, RoleName requesterRole) {
        ChatRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chat #" + roomId));
        boolean isStaff = requesterRole == RoleName.ADMIN || requesterRole == RoleName.STAFF_CSKH;
        if (!isStaff && !room.getCustomer().getId().equals(requesterId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem phòng chat này");
        }
        return messageRepository.findByRoomIdOrderByCreatedAtAsc(roomId).stream().map(this::toMessageDto).toList();
    }

    @Transactional
    public ChatMessageDto sendMessage(Long roomId, Long senderId, RoleName senderRole, SendMessageRequest req) {
        ChatRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chat #" + roomId));
        boolean isStaff = senderRole == RoleName.ADMIN || senderRole == RoleName.STAFF_CSKH;
        if (!isStaff && !room.getCustomer().getId().equals(senderId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền nhắn tin vào phòng này");
        }
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người gửi"));
        if (isStaff && room.getAssignedStaff() == null) {
            room.setAssignedStaff(sender);
        }
        room.setLastMessageAt(LocalDateTime.now());
        roomRepository.save(room);

        ChatMessage msg = new ChatMessage();
        msg.setRoom(room);
        msg.setSender(sender);
        msg.setSenderRole(senderRole.name());
        msg.setContent(req.content().trim());
        msg.setImageUrl(req.imageUrl());
        ChatMessageDto dto = toMessageDto(messageRepository.save(msg));

        messagingTemplate.convertAndSend("/topic/chat.room." + roomId, dto);
        return dto;
    }

    @Transactional(readOnly = true)
    public ChatbotResponse askAiAssistant(String rawMessage) {
        String msg = rawMessage.toLowerCase().trim();

        // 1. Chính sách đóng gói / chống hàng giả
        if (msg.contains("thật") || msg.contains("giả") || msg.contains("chính hãng") || msg.contains("đóng gói") || msg.contains("cong")) {
            return new ChatbotResponse(
                    "Toàn bộ thẻ ở shop đều là hàng chính hãng (Anh/Nhật), kiểm tra kỹ trước khi đăng bán. Khi gửi hàng, mỗi thẻ lẻ đều được bọc sleeve, kẹp toploader, ép hai mặt bìa cứng rồi mới quấn chống sốc để thẻ không bị cong góc. Với thẻ PSA/BGS/CGC, bạn có thể bấm thẳng vào mã Cert trên trang sản phẩm để check trên web hãng.",
                    List.of(),
                    false
            );
        }

        // 2. Giải thích tình trạng NM/LP/MP/HP & Graded
        if (msg.contains("nm") || msg.contains("lp") || msg.contains("condition") || msg.contains("tình trạng") || msg.contains("psa")) {
            List<CatalogDtos.ProductSummaryResponse> graded = catalogService
                    .searchProducts(null, ProductType.GRADED, null, null, null, null, null, null, null, null, null, true, "best_selling", 0, 3)
                    .items();
            return new ChatbotResponse(
                    "Mình giải thích nhanh các mức độ mới của thẻ tại shop:\n- NM (Near Mint): Thẻ gần như mới, mặt trước đẹp, viền hầu như không tróc trắng.\n- LP (Lightly Played): Có vài chấm trắng nhỏ ở mép sau hoặc xước dăm rất nhẹ.\n- MP/HP: Đã qua sử dụng rõ hơn, giá mềm hơn cho bạn mua về lắp deck đánh.\n- Graded (PSA/BGS/CGC): Thẻ đã chấm điểm và đóng hộp kín, có mã Cert tra cứu.",
                    graded,
                    false
            );
        }

        // 3. Chính sách đổi trả / COD / hoàn tiền
        if (msg.contains("đổi trả") || msg.contains("hoàn tiền") || msg.contains("cod") || msg.contains("ship") || msg.contains("vận chuyển")) {
            return new ChatbotResponse(
                    "Thông tin giao hàng & đổi trả của shop:\n- Đổi trả trong 7 ngày nếu thẻ bị lỗi, giao sai hoặc móp khi vận chuyển (nhớ quay video lúc khui hộp giúp shop nhé).\n- Ship COD áp dụng cho đơn hàng có sẵn dưới 3 triệu. Đơn trên 3 triệu hoặc hàng Pre-order chuyển khoản VietQR để shop giữ hàng 15 phút.\n- Nội thành TP.HCM và Hà Nội có giao hỏa tốc 2-4 giờ.",
                    List.of(),
                    false
            );
        }

        // 4. Cần gặp nhân viên
        if (msg.contains("nhân viên") || msg.contains("cskh") || msg.contains("khiếu nại") || msg.contains("lỗi đơn")) {
            return new ChatbotResponse(
                    "Bạn bấm sang tab \"Nhắn với shop\" ngay bên cạnh để trao đổi trực tiếp với nhân viên nhé, bên mình sẽ kiểm tra và hỗ trợ liền.",
                    List.of(),
                    true
            );
        }

        // 5. Gợi ý theo ngân sách (VD: "dưới 500k", "dưới 2 triệu")
        BigDecimal budget = extractBudget(msg);
        ProductType detectedType = null;
        if (msg.contains("box") || msg.contains("etb") || msg.contains("pack") || msg.contains("sealed") || msg.contains("hộp")) {
            detectedType = ProductType.SEALED;
        } else if (msg.contains("slab") || msg.contains("psa") || msg.contains("chấm điểm")) {
            detectedType = ProductType.GRADED;
        } else if (msg.contains("sleeve") || msg.contains("toploader") || msg.contains("binder") || msg.contains("phụ kiện")) {
            detectedType = ProductType.ACCESSORY;
        }

        if (budget != null || detectedType != null) {
            List<CatalogDtos.ProductSummaryResponse> items = catalogService
                    .searchProducts(null, detectedType, null, null, null, null, null, null, budget, null, null, true, "best_selling", 0, 4)
                    .items();
            String reply = items.isEmpty()
                    ? "Hiện shop chưa có mẫu nào đúng tầm giá này. Bạn thử tăng ngân sách thêm chút hoặc nhắn trực tiếp cho shop để tìm giúp nhé."
                    : "Shop đang có sẵn mấy mẫu này khớp với nhu cầu của bạn, xem thử nha:";
            return new ChatbotResponse(reply, items, false);
        }

        // 6. Tìm trực tiếp theo tên Pokémon / Set (Charizard, Pikachu, Umbreon, Mew, 151...)
        String searchWord = extractPokemonKeyword(msg);
        List<CatalogDtos.ProductSummaryResponse> found = productRepository.searchAutocomplete(searchWord).stream()
                .limit(4)
                .map(catalogService::toSummary)
                .toList();

        if (!found.isEmpty()) {
            return new ChatbotResponse(
                    "Mình tìm thấy " + found.size() + " sản phẩm liên quan tới \"" + searchWord + "\" đang có sẵn:",
                    found,
                    false
            );
        }

        // Default fallback: gợi ý sản phẩm nổi bật
        List<CatalogDtos.ProductSummaryResponse> featured = catalogService
                .searchProducts(null, null, null, null, null, null, null, null, null, null, true, true, "best_selling", 0, 3)
                .items();
        return new ChatbotResponse(
                "Chào bạn! Bạn cần tìm thẻ nào cứ gõ tên Pokémon (như Charizard, Pikachu, Umbreon), gõ tầm tiền (như \"hộp dưới 2 triệu\") hoặc hỏi về tình trạng thẻ NM/LP, phí ship và đổi trả nhé.\nVài mẫu đang được tìm nhiều ở shop:",
                featured,
                false
        );
    }

    private BigDecimal extractBudget(String msg) {
        Matcher mTrieu = Pattern.compile("(\\d+(?:[.,]\\d+)?)\\s*(triệu|trieu|tr|m)").matcher(msg);
        if (mTrieu.find()) {
            double val = Double.parseDouble(mTrieu.group(1).replace(",", "."));
            return BigDecimal.valueOf((long) (val * 1_000_000));
        }
        Matcher mNghin = Pattern.compile("(\\d+)\\s*(k|nghìn|nghin)").matcher(msg);
        if (mNghin.find()) {
            long val = Long.parseLong(mNghin.group(1));
            return BigDecimal.valueOf(val * 1_000L);
        }
        return null;
    }

    private String extractPokemonKeyword(String msg) {
        for (String known : List.of("charizard", "pikachu", "umbreon", "mew", "gengar", "rayquaza", "lugia", "eevee", "151", "prismatic", "crown zenith", "evolving", "sleeve", "toploader", "binder")) {
            if (msg.contains(known)) return known;
        }
        String cleaned = msg.replaceAll("(tìm|mua|cho mình|giá|thẻ|bài|pokemon|có|không|\\?)", "").trim();
        return cleaned.length() >= 2 ? cleaned : msg;
    }

    private ChatRoomDto toRoomDto(ChatRoom r) {
        return new ChatRoomDto(r.getId(), r.getCustomer().getId(), r.getCustomer().getFullName(),
                r.getCustomer().getEmail(), r.getSubject(), r.getStatus(), r.getLastMessageAt());
    }

    private ChatMessageDto toMessageDto(ChatMessage m) {
        return new ChatMessageDto(m.getId(), m.getRoom().getId(), m.getSender().getId(),
                m.getSender().getFullName(), m.getSenderRole(), m.getContent(), m.getImageUrl(), m.getCreatedAt());
    }
}
