package com.pokevault.modules.inventory;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.catalog.ProductVariant;
import com.pokevault.modules.catalog.ProductVariantRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class InventoryService {

    private final ProductVariantRepository variantRepository;
    private final StockReservationRepository reservationRepository;
    private final InventoryLogRepository logRepository;

    public InventoryService(ProductVariantRepository variantRepository,
                            StockReservationRepository reservationRepository,
                            InventoryLogRepository logRepository) {
        this.variantRepository = variantRepository;
        this.reservationRepository = reservationRepository;
        this.logRepository = logRepository;
    }

    @Transactional
    public void reserveStock(Long orderId, String orderCode, Long variantId, int qty, LocalDateTime expiresAt, String actor) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể sản phẩm #" + variantId));
        if (!Boolean.TRUE.equals(variant.getActive())) {
            throw new BusinessException("Sản phẩm đã ngừng kinh doanh: " + variant.getSku());
        }
        if (variant.getAvailableStock() < qty) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Không đủ tồn kho cho SKU " + variant.getSku() + " (còn lại: " + variant.getAvailableStock() + ")");
        }
        variant.setAvailableStock(variant.getAvailableStock() - qty);
        variant.setReservedStock(variant.getReservedStock() + qty);
        variantRepository.saveAndFlush(variant);

        StockReservation res = new StockReservation();
        res.setOrderId(orderId);
        res.setVariant(variant);
        res.setQuantity(qty);
        res.setStatus("ACTIVE");
        res.setExpiresAt(expiresAt);
        reservationRepository.save(res);

        recordLog(variant.getId(), "RESERVE", -qty, orderCode, "Giữ chỗ tạm thời cho đơn thanh toán online", actor);
    }

    @Transactional
    public void deductDirectStock(String orderCode, Long variantId, int qty, String actor) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể sản phẩm #" + variantId));
        if (!Boolean.TRUE.equals(variant.getActive())) {
            throw new BusinessException("Sản phẩm đã ngừng kinh doanh: " + variant.getSku());
        }
        if (variant.getAvailableStock() < qty) {
            throw new BusinessException(HttpStatus.CONFLICT,
                    "Không đủ tồn kho cho SKU " + variant.getSku() + " (còn lại: " + variant.getAvailableStock() + ")");
        }
        variant.setAvailableStock(variant.getAvailableStock() - qty);
        variantRepository.saveAndFlush(variant);
        recordLog(variant.getId(), "DIRECT_SALE", -qty, orderCode, "Trừ tồn kho cho đơn COD", actor);
    }

    @Transactional
    public void commitReservations(Long orderId, String orderCode, String actor) {
        List<StockReservation> activeList = reservationRepository.findByOrderIdAndStatus(orderId, "ACTIVE");
        for (StockReservation res : activeList) {
            ProductVariant variant = res.getVariant();
            variant.setReservedStock(Math.max(0, variant.getReservedStock() - res.getQuantity()));
            variantRepository.saveAndFlush(variant);
            res.setStatus("COMMITTED");
            reservationRepository.save(res);
            recordLog(variant.getId(), "COMMIT", 0, orderCode, "Xác nhận trừ kho sau khi thanh toán online thành công", actor);
        }
    }

    @Transactional
    public boolean releaseReservations(Long orderId, String orderCode, String reason, String actor) {
        List<StockReservation> activeList = reservationRepository.findByOrderIdAndStatus(orderId, "ACTIVE");
        if (activeList.isEmpty()) return false;
        for (StockReservation res : activeList) {
            ProductVariant variant = res.getVariant();
            variant.setReservedStock(Math.max(0, variant.getReservedStock() - res.getQuantity()));
            variant.setAvailableStock(variant.getAvailableStock() + res.getQuantity());
            variantRepository.saveAndFlush(variant);
            res.setStatus("RELEASED");
            reservationRepository.save(res);
            recordLog(variant.getId(), "RELEASE", res.getQuantity(), orderCode, reason, actor);
        }
        return true;
    }

    @Transactional
    public void restoreStock(String orderCode, Long variantId, int qty, String changeType, String note, String actor) {
        ProductVariant variant = variantRepository.findById(variantId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy biến thể sản phẩm #" + variantId));
        variant.setAvailableStock(variant.getAvailableStock() + qty);
        variantRepository.saveAndFlush(variant);
        recordLog(variant.getId(), changeType, qty, orderCode, note, actor);
    }

    @Transactional
    public void logManualStockChange(Long variantId, String sku, int delta, String note, String actor) {
        if (delta == 0) return;
        String changeType = delta > 0 ? "RESTOCK" : "MANUAL_ADJUST";
        String finalNote = (note != null && !note.isBlank()) ? note.trim() : (delta > 0 ? "Nhập bổ sung tồn kho" : "Điều chỉnh giảm tồn kho");
        recordLog(variantId, changeType, delta, sku, finalNote, actor != null ? actor : "ADMIN");
    }

    public record InventoryLogDto(
            Long id, Long variantId, String sku, String productName,
            String changeType, Integer quantityDelta, String referenceCode,
            String note, String createdBy, LocalDateTime createdAt
    ) {}

    @Transactional(readOnly = true)
    public List<InventoryLogDto> listRecentLogs(Long variantId) {
        List<InventoryLog> logs = variantId != null
                ? logRepository.findTop50ByVariantIdOrderByCreatedAtDesc(variantId)
                : logRepository.findTop100ByOrderByCreatedAtDesc();
        List<Long> variantIds = logs.stream().map(InventoryLog::getVariantId).distinct().toList();
        Map<Long, ProductVariant> variantMap = variantRepository.findAllById(variantIds).stream()
                .collect(Collectors.toMap(ProductVariant::getId, v -> v));
        return logs.stream().map(l -> {
            ProductVariant v = variantMap.get(l.getVariantId());
            return new InventoryLogDto(
                    l.getId(), l.getVariantId(),
                    v != null ? v.getSku() : ("#" + l.getVariantId()),
                    v != null ? v.getProduct().getName() : "—",
                    l.getChangeType(), l.getQuantityDelta(), l.getReferenceCode(),
                    l.getNote(), l.getCreatedBy(), l.getCreatedAt()
            );
        }).toList();
    }

    public List<StockReservation> findExpiredActiveReservations() {
        return reservationRepository.findByStatusAndExpiresAtBefore("ACTIVE", LocalDateTime.now());
    }

    private void recordLog(Long variantId, String type, int delta, String refCode, String note, String actor) {
        InventoryLog log = new InventoryLog();
        log.setVariantId(variantId);
        log.setChangeType(type);
        log.setQuantityDelta(delta);
        log.setReferenceCode(refCode);
        log.setNote(note);
        log.setCreatedBy(actor);
        logRepository.save(log);
    }
}
