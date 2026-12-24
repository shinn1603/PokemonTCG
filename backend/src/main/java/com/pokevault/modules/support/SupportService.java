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
                    "PokéVault cam kết 100% thẻ Pokémon TCG chính hãng (EN/JP). Mọi thẻ lẻ đều được đóng gói chuẩn 4 lớp: Penny Sleeve → Toploader cứng → Kẹp bìa cứng 2 mặt → Túi xốp hơi chống nước. Với thẻ PSA/BGS/CGC, bạn có thể bấm trực tiếp vào Cert Number trên trang sản phẩm để tra cứu trên hệ thống của hãng chấm điểm!",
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
                    "Thang đánh giá tình trạng thẻ tại PokéVault:\n• NM (Near Mint): Như mới, cạnh sắc nét, gần như không trầy.\n• LP (Lightly Played): Có vết trắng mép nhẹ ở mặt sau.\n• MP/HP: Có dấu hiệu chơi/xước rõ, giá rất tiết kiệm cho người chơi Deck.\n• Graded (PSA/BGS/CGC): Đã được tổ chức quốc tế chấm điểm (9, 9.5, 10) và đóng hộp bảo vệ kèm mã Cert xác thực.",
                    graded,
                    false
            );
        }

        // 3. Chính sách đổi trả / COD / hoàn tiền
        if (msg.contains("đổi trả") || msg.contains("hoàn tiền") || msg.contains("cod") || msg.contains("ship") || msg.contains("vận chuyển")) {
            return new ChatbotResponse(
                    "Chính sách PokéVault:\n• Đổi trả/Hoàn tiền trong 7 ngày kể từ khi nhận hàng (bắt buộc có video mở hộp nguyên kiện). Hoàn tiền tức thì về PokéPoint hoặc chuyển khoản ngân hàng 1–3 ngày làm việc.\n• Hỗ trợ COD cho đơn có sẵn ≤ 3.000.000đ. Đơn giá trị cao hoặc Pre-order vui lòng thanh toán VietQR/MoMo để giữ chỗ tồn kho 15 phút.\n• Nội thành TP.HCM & Hà Nội hỗ trợ Giao hỏa tốc 2–4 giờ!",
                    List.of(),
                    false
            );
        }

        // 4. Cần gặp nhân viên
        if (msg.contains("nhân viên") || msg.contains("cskh") || msg.contains("khiếu nại") || msg.contains("lỗi đơn")) {
            return new ChatbotResponse(
                    "Mình đã ghi nhận yêu cầu hỗ trợ chuyên sâu của bạn. Bạn vui lòng chuyển sang tab 'Chat CSKH trực tuyến' ngay bên cạnh để kết nối trực tiếp với nhân viên PokéVault nhé!",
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
                    ? "Hiện kho chưa có sản phẩm khớp chính xác tiêu chí này. Bạn thử mở rộng ngân sách hoặc nhắn trực tiếp CSKH để đặt tìm thẻ nhé!"
                    : "Dưới đây là các sản phẩm Pokémon TCG nổi bật phù hợp nhất với nhu cầu của bạn đang có sẵn trong kho PokéVault:";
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
                    "Mình tìm thấy " + found.size() + " sản phẩm liên quan đến \"" + searchWord + "\" đang có mặt tại PokéVault:",
                    found,
                    false
            );
        }

        // Default fallback: gợi ý sản phẩm nổi bật
        List<CatalogDtos.ProductSummaryResponse> featured = catalogService
                .searchProducts(null, null, null, null, null, null, null, null, null, null, true, true, "best_selling", 0, 3)
                .items();
        return new ChatbotResponse(
                "Xin chào Trainer! Mình là Trợ lý AI PokéVault. Bạn có thể hỏi mình:\n• Tìm thẻ theo tên (VD: \"Charizard\", \"Umbreon\", \"Pikachu\", \"151\")\n• Gợi ý theo ngân sách (VD: \"Hộp dưới 2 triệu\", \"Thẻ dưới 500k\")\n• Giải thích độ hiếm, Condition NM/LP, PSA 10 hoặc chính sách đổi trả/COD.\nDưới đây là vài sản phẩm hot nhất hôm nay:",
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
