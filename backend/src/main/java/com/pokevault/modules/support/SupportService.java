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
import com.pokevault.modules.storefront.StorefrontConfigService;
import com.pokevault.modules.storefront.SupportFaq;
import com.pokevault.modules.storefront.SupportFaqRepository;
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
    long countByRoomIdAndSenderRoleAndReadFalse(Long roomId, String senderRole);
}

@Service
public class SupportService {

    private final ChatRoomRepository roomRepository;
    private final ChatMessageRepository messageRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final CatalogService catalogService;
    private final SimpMessagingTemplate messagingTemplate;
    private final SupportFaqRepository faqRepository;
    private final StorefrontConfigService storefrontConfigService;

    public SupportService(ChatRoomRepository roomRepository,
                          ChatMessageRepository messageRepository,
                          UserRepository userRepository,
                          ProductRepository productRepository,
                          CatalogService catalogService,
                          SimpMessagingTemplate messagingTemplate,
                          SupportFaqRepository faqRepository,
                          StorefrontConfigService storefrontConfigService) {
        this.roomRepository = roomRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.catalogService = catalogService;
        this.messagingTemplate = messagingTemplate;
        this.faqRepository = faqRepository;
        this.storefrontConfigService = storefrontConfigService;
    }

    public record ChatRoomDto(Long id, Long customerId, String customerName, String customerEmail,
                              String subject, String status, long unreadCount, LocalDateTime lastMessageAt) {}

    public record UpdateRoomStatusRequest(@NotBlank String status) {}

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

    @Transactional
    public List<ChatMessageDto> getMessages(Long roomId, Long requesterId, RoleName requesterRole) {
        ChatRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chat #" + roomId));
        boolean isStaff = requesterRole == RoleName.ADMIN || requesterRole == RoleName.STAFF_CSKH;
        if (!isStaff && !room.getCustomer().getId().equals(requesterId)) {
            throw new BusinessException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem phòng chat này");
        }
        List<ChatMessage> msgs = messageRepository.findByRoomIdOrderByCreatedAtAsc(roomId);
        if (isStaff) {
            boolean changed = false;
            for (ChatMessage m : msgs) {
                if ("CUSTOMER".equals(m.getSenderRole()) && !Boolean.TRUE.equals(m.getRead())) {
                    m.setRead(true);
                    changed = true;
                }
            }
            if (changed) {
                messageRepository.saveAll(msgs);
            }
        }
        return msgs.stream().map(this::toMessageDto).toList();
    }

    @Transactional
    public ChatRoomDto toggleRoomStatus(Long roomId, String status) {
        String normalized = status != null ? status.trim().toUpperCase() : "";
        if (!"OPEN".equals(normalized) && !"CLOSED".equals(normalized)) {
            throw new BusinessException("Trạng thái hội thoại phải là OPEN hoặc CLOSED");
        }
        ChatRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phòng chat #" + roomId));
        room.setStatus(normalized);
        return toRoomDto(roomRepository.save(room));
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

        // 1. Cần gặp nhân viên
        if (msg.contains("nhân viên") || msg.contains("cskh") || msg.contains("khiếu nại") || msg.contains("lỗi đơn")) {
            return new ChatbotResponse(
                    "Vui lòng chuyển sang mục \"Chat nhân viên\" để trao đổi trực tiếp với bộ phận hỗ trợ.",
                    List.of(),
                    true
            );
        }

        // 2. Match dynamic FAQs from database (support_faqs) before budget/catalog fallback
        BigDecimal budget = extractBudget(msg);
        if (budget == null) {
            List<SupportFaq> faqs = faqRepository.findByActiveTrueOrderBySortOrderAscIdAsc();
            for (SupportFaq faq : faqs) {
                boolean matched = msg.equalsIgnoreCase(faq.getQuestion().trim());
                if (!matched && faq.getKeywords() != null) {
                    for (String kw : faq.getKeywords().split(",")) {
                        String k = kw.trim().toLowerCase();
                        if (!k.isEmpty() && msg.contains(k)) {
                            matched = true;
                            break;
                        }
                    }
                }
                if (matched) {
                    List<CatalogDtos.ProductSummaryResponse> suggested = List.of();
                    if (faq.getRelatedProductType() != null && !faq.getRelatedProductType().isBlank()) {
                        try {
                            ProductType pt = ProductType.valueOf(faq.getRelatedProductType().trim().toUpperCase());
                            suggested = catalogService
                                    .searchProducts(null, pt, null, null, null, null, null, null, null, null, null, true, "best_selling", 0, 3)
                                    .items();
                        } catch (IllegalArgumentException ignored) {}
                    }
                    return new ChatbotResponse(
                            storefrontConfigService.interpolatePlaceholders(faq.getAnswer()),
                            suggested,
                            false
                    );
                }
            }
        }

        // 3. Gợi ý theo ngân sách (VD: "dưới 500k", "dưới 2 triệu")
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
                    ? "Hiện chưa có sản phẩm phù hợp tầm giá này. Vui lòng thử mức giá khác hoặc liên hệ nhân viên."
                    : "Các sản phẩm phù hợp với yêu cầu:";
            return new ChatbotResponse(reply, items, false);
        }

        // 4. Tìm trực tiếp theo tên sản phẩm / bộ mở rộng trong CSDL
        String searchWord = extractSearchKeyword(msg);
        List<CatalogDtos.ProductSummaryResponse> found = productRepository.searchAutocomplete(searchWord).stream()
                .limit(4)
                .map(catalogService::toSummary)
                .toList();

        if (!found.isEmpty()) {
            return new ChatbotResponse(
                    "Tìm thấy " + found.size() + " sản phẩm liên quan đến \"" + searchWord + "\":",
                    found,
                    false
            );
        }

        // 5. Fallback: gợi ý sản phẩm nổi bật từ CSDL
        List<CatalogDtos.ProductSummaryResponse> featured = catalogService
                .searchProducts(null, null, null, null, null, null, null, null, null, null, true, true, "best_selling", 0, 3)
                .items();
        return new ChatbotResponse(
                "Vui lòng nhập tên sản phẩm, mức giá (VD: hộp dưới 2 triệu) hoặc chọn một câu hỏi gợi ý bên trên.\nSản phẩm nổi bật hiện có:",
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

    private String extractSearchKeyword(String msg) {
        String cleaned = msg.replaceAll("(tìm|mua|cho mình|giá|thẻ|bài|pokemon|có|không|\\?)", "").trim();
        return cleaned.length() >= 2 ? cleaned : msg;
    }

    private ChatRoomDto toRoomDto(ChatRoom r) {
        long unread = messageRepository.countByRoomIdAndSenderRoleAndReadFalse(r.getId(), "CUSTOMER");
        return new ChatRoomDto(r.getId(), r.getCustomer().getId(), r.getCustomer().getFullName(),
                r.getCustomer().getEmail(), r.getSubject(), r.getStatus(), unread, r.getLastMessageAt());
    }

    private ChatMessageDto toMessageDto(ChatMessage m) {
        return new ChatMessageDto(m.getId(), m.getRoom().getId(), m.getSender().getId(),
                m.getSender().getFullName(), m.getSenderRole(), m.getContent(), m.getImageUrl(), m.getCreatedAt());
    }
}
