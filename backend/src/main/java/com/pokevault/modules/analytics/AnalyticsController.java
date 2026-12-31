package com.pokevault.modules.analytics;

import com.pokevault.common.ApiResponse;
import com.pokevault.modules.auth.RoleName;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.Product;
import com.pokevault.modules.catalog.ProductRepository;
import com.pokevault.modules.catalog.ProductVariantRepository;
import com.pokevault.modules.order.Order;
import com.pokevault.modules.order.OrderRepository;
import com.pokevault.modules.order.OrderStatus;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin/analytics")
public class AnalyticsController {

    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final UserRepository userRepository;

    public AnalyticsController(OrderRepository orderRepository,
                               ProductRepository productRepository,
                               ProductVariantRepository variantRepository,
                               UserRepository userRepository) {
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.userRepository = userRepository;
    }

    public record DailyRevenuePoint(String date, BigDecimal revenue, long orderCount) {}
    public record TopProductStat(Long id, String name, String productType, int soldCount, BigDecimal ratingAvg) {}
    public record LowStockItem(Long variantId, String sku, String productName, String variantSummary, int availableStock, int reservedStock) {}

    public record DashboardResponse(
            BigDecimal totalRevenue,
            long totalOrders,
            BigDecimal averageOrderValue,
            double cancellationRatePercent,
            long totalCustomers,
            long totalProducts,
            Map<String, Long> ordersByStatus,
            List<DailyRevenuePoint> revenueLast7Days,
            List<TopProductStat> topSellingProducts,
            List<LowStockItem> lowStockAlerts
    ) {}

    @GetMapping("/dashboard")
    public ApiResponse<DashboardResponse> dashboard() {
        List<Order> allOrders = orderRepository.findAllByOrderByCreatedAtDesc();

        java.util.Set<OrderStatus> realizedStatuses = java.util.Set.of(
                OrderStatus.CONFIRMED,
                OrderStatus.PACKING,
                OrderStatus.SHIPPING,
                OrderStatus.DELIVERED,
                OrderStatus.COMPLETED,
                OrderStatus.RETURN_REJECTED
        );

        List<Order> validRevenueOrders = allOrders.stream()
                .filter(o -> realizedStatuses.contains(o.getStatus()))
                .toList();

        BigDecimal totalRevenue = validRevenueOrders.stream()
                .map(Order::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal aov = validRevenueOrders.isEmpty()
                ? BigDecimal.ZERO
                : totalRevenue.divide(BigDecimal.valueOf(validRevenueOrders.size()), 0, RoundingMode.HALF_UP);

        long cancelledCount = allOrders.stream()
                .filter(o -> o.getStatus() == OrderStatus.CANCELLED || o.getStatus() == OrderStatus.REFUNDED)
                .count();
        double cancelRate = allOrders.isEmpty() ? 0.0
                : Math.round((cancelledCount * 10000.0) / allOrders.size()) / 100.0;

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (OrderStatus s : OrderStatus.values()) {
            long count = allOrders.stream().filter(o -> o.getStatus() == s).count();
            if (count > 0) byStatus.put(s.name(), count);
        }

        LocalDate today = LocalDate.now();
        List<DailyRevenuePoint> last7 = new java.util.ArrayList<>();
        for (int i = 6; i >= 0; i--) {
            LocalDate day = today.minusDays(i);
            List<Order> dayOrders = validRevenueOrders.stream()
                    .filter(o -> o.getCreatedAt().toLocalDate().equals(day))
                    .toList();
            BigDecimal rev = dayOrders.stream().map(Order::getGrandTotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            last7.add(new DailyRevenuePoint(day.toString(), rev, dayOrders.size()));
        }

        List<TopProductStat> topProducts = productRepository.findAll(Sort.by(Sort.Direction.DESC, "soldCount"))
                .stream()
                .filter(p -> Boolean.TRUE.equals(p.getActive()))
                .limit(6)
                .map(p -> new TopProductStat(p.getId(), p.getName(), p.getProductType().name(), p.getSoldCount(), p.getRatingAvg()))
                .toList();

        List<LowStockItem> lowStock = variantRepository.findLowStockVariants().stream()
                .limit(10)
                .map(v -> new LowStockItem(v.getId(), v.getSku(), v.getProduct().getName(), v.buildSummaryLabel(),
                        v.getAvailableStock(), v.getReservedStock()))
                .toList();

        return ApiResponse.ok(new DashboardResponse(
                totalRevenue, allOrders.size(), aov, cancelRate,
                userRepository.countByRole(RoleName.CUSTOMER), productRepository.countByActiveTrue(),
                byStatus, last7, topProducts, lowStock
        ));
    }
}
