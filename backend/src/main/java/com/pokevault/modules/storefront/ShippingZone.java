package com.pokevault.modules.storefront;

import jakarta.persistence.*;

import java.math.BigDecimal;

@Entity
@Table(name = "shipping_zones")
public class ShippingZone {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "province_name", nullable = false, unique = true, length = 120)
    private String provinceName;

    @Column(name = "is_metro", nullable = false)
    private Boolean metro = false;

    @Column(name = "standard_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal standardFee = BigDecimal.valueOf(35_000);

    @Column(name = "standard_eta", nullable = false, length = 80)
    private String standardEta = "2 - 4 ngày";

    @Column(name = "express_enabled", nullable = false)
    private Boolean expressEnabled = false;

    @Column(name = "express_fee", nullable = false, precision = 15, scale = 2)
    private BigDecimal expressFee = BigDecimal.ZERO;

    @Column(name = "express_eta", length = 80)
    private String expressEta;

    @Column(name = "carriers_json", nullable = false, columnDefinition = "TEXT")
    private String carriersJson = "[]";

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder = 0;

    @Column(nullable = false)
    private Boolean active = true;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getProvinceName() { return provinceName; }
    public void setProvinceName(String provinceName) { this.provinceName = provinceName; }
    public Boolean getMetro() { return metro; }
    public void setMetro(Boolean metro) { this.metro = metro; }
    public BigDecimal getStandardFee() { return standardFee; }
    public void setStandardFee(BigDecimal standardFee) { this.standardFee = standardFee; }
    public String getStandardEta() { return standardEta; }
    public void setStandardEta(String standardEta) { this.standardEta = standardEta; }
    public Boolean getExpressEnabled() { return expressEnabled; }
    public void setExpressEnabled(Boolean expressEnabled) { this.expressEnabled = expressEnabled; }
    public BigDecimal getExpressFee() { return expressFee; }
    public void setExpressFee(BigDecimal expressFee) { this.expressFee = expressFee; }
    public String getExpressEta() { return expressEta; }
    public void setExpressEta(String expressEta) { this.expressEta = expressEta; }
    public String getCarriersJson() { return carriersJson; }
    public void setCarriersJson(String carriersJson) { this.carriersJson = carriersJson; }
    public Integer getSortOrder() { return sortOrder; }
    public void setSortOrder(Integer sortOrder) { this.sortOrder = sortOrder; }
    public Boolean getActive() { return active; }
    public void setActive(Boolean active) { this.active = active; }
}
