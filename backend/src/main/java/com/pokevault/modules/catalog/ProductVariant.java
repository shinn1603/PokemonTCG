package com.pokevault.modules.catalog;

import jakarta.persistence.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "product_variants")
public class ProductVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false, unique = true, length = 100)
    private String sku;

    @Column(nullable = false, length = 20)
    private String language = "EN";

    @Column(nullable = false, length = 40)
    private String finish = "NORMAL";

    @Column(name = "card_condition", nullable = false, length = 20)
    private String cardCondition = "NM";

    @Column(name = "grading_company", length = 20)
    private String gradingCompany;

    @Column(name = "grade_score", length = 15)
    private String gradeScore;

    @Column(name = "cert_number", length = 60)
    private String certNumber;

    @Column(nullable = false, precision = 15, scale = 2)
    private BigDecimal price;

    @Column(name = "original_price", precision = 15, scale = 2)
    private BigDecimal originalPrice;

    @Column(name = "available_stock", nullable = false)
    private Integer availableStock = 0;

    @Column(name = "reserved_stock", nullable = false)
    private Integer reservedStock = 0;

    @Column(name = "low_stock_threshold", nullable = false)
    private Integer lowStockThreshold = 3;

    @Column(name = "is_active", nullable = false)
    private Boolean active = true;

    @Column(name = "seller_id")
    private Long sellerId;

    @Version
    @Column(nullable = false)
    private Long version = 0L;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public String buildSummaryLabel() {
        String skuUpper = sku != null ? sku.toUpperCase() : "";
        if (gradingCompany != null && !gradingCompany.isBlank()) {
            return language + " · " + gradingCompany + " " + (gradeScore != null ? gradeScore : "")
                    + (certNumber != null ? " (#" + certNumber + ")" : "");
        }
        if ("SEALED".equalsIgnoreCase(cardCondition) || "SEALED".equalsIgnoreCase(finish)) {
            String packLabel;
            if (skuUpper.contains("-BB-") || skuUpper.endsWith("-BB")) {
                packLabel = "Booster Box (36 Packs)";
            } else if (skuUpper.contains("-ETB-") || skuUpper.endsWith("-ETB")) {
                packLabel = "Elite Trainer Box (ETB)";
            } else if (skuUpper.contains("-PACK-") || skuUpper.endsWith("-PACK")) {
                packLabel = "Gói lẻ (1 Pack)";
            } else {
                packLabel = "Nguyên seal";
            }
            return (language != null && !"NA".equalsIgnoreCase(language) ? language + " · " : "") + packLabel;
        }
        if ("NA".equalsIgnoreCase(language) || "NEW".equalsIgnoreCase(cardCondition)) {
            if (skuUpper.endsWith("-BLK") && skuUpper.contains("MATTE")) return "Màu đen nhám (100 cái)";
            if (skuUpper.endsWith("-CLR") && skuUpper.contains("MATTE")) return "Trong suốt (100 cái)";
            if (skuUpper.contains("TOPLOADER")) return "Combo 25 Toploader + 100 Sleeve";
            if (skuUpper.contains("VAULTX")) return "9 ngăn · 360 thẻ (Đen)";
            return "Tiêu chuẩn · Mới";
        }
        String finishLabel = switch (finish != null ? finish.toUpperCase() : "") {
            case "ALT_ART" -> "Alt Art";
            case "FULL_ART" -> "Full Art";
            case "HOLO" -> "Holo";
            case "REVERSE_HOLO" -> "Reverse Holo";
            case "NORMAL" -> "Thường";
            default -> finish;
        };
        return language + " · " + finishLabel + " · " + cardCondition;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Product getProduct() { return product; }
    public void setProduct(Product product) { this.product = product; }
    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }
    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }
    public String getFinish() { return finish; }
    public void setFinish(String finish) { this.finish = finish; }
    public String getCardCondition() { return cardCondition; }
    public void setCardCondition(String cardCondition) { this.cardCondition = cardCondition; }
    public String getGradingCompany() { return gradingCompany; }
    public void setGradingCompany(String gradingCompany) { this.gradingCompany = gradingCompany; }
    public String getGradeScore() { return gradeScore; }
    public void setGradeScore(String gradeScore) { this.gradeScore = gradeScore; }
    public String getCertNumber() { return certNumber; }
    public void setCertNumber(String certNumber) { this.certNumber = certNumber; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public BigDecimal getOriginalPrice() { return originalPrice; }
    public void setOriginalPrice(BigDecimal originalPrice) { this.originalPrice = originalPrice; }
    public Integer getAvailableStock() { return availableStock; }
    public void setAvailableStock(Integer availableStock) { this.availableStock = availableStock; }
    public Integer getReservedStock() { return reservedStock; }
    public void setReservedStock(Integer reservedStock) { this.reservedStock = reservedStock; }
    public Integer getLowStockThreshold() { return lowStockThreshold; }
    public void setLowStockThreshold(Integer lowStockThreshold) { this.lowStockThreshold = lowStockThreshold; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
    public Long getSellerId() { return sellerId; }
    public void setSellerId(Long sellerId) { this.sellerId = sellerId; }
    public Long getVersion() { return version; }
    public void setVersion(Long version) { this.version = version; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
