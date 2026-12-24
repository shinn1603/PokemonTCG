# KẾ HOẠCH XÂY DỰNG WEBSITE THƯƠNG MẠI ĐIỆN TỬ BÁN THẺ POKÉMON TCG

> **Mục tiêu:** Đồ án môn Thương mại điện tử đạt chuẩn nghiệp vụ cao, phản ánh đúng đặc thù ngành sưu tầm/giao dịch thẻ bài Pokémon TCG, đồng thời có kiến trúc sạch và sẵn sàng mở rộng tính năng về sau.  
> **Tech Stack:** Spring Boot 3 (Java 21, REST API) + Next.js (TypeScript, Tailwind CSS) + PostgreSQL + Redis (tùy chọn/khuyến nghị) + Docker.

---

## 1. Định vị mô hình & Đối tượng sử dụng

### 1.1. Mô hình kinh doanh
- **Giai đoạn đồ án (MVP → Full):** Mô hình **B2C chuyên biệt (Niche E-commerce Store)** chuyên cung cấp thẻ bài Pokémon TCG chính hãng (thẻ lẻ, hộp nguyên seal, thẻ chấm điểm và phụ kiện bảo quản).
- **Khả năng mở rộng (Scalable Design):** Thiết kế sẵn cấu trúc dữ liệu và module để dễ dàng mở rộng lên **Buylist (Thu mua/Đổi thẻ cũ)**, **Marketplace ký gửi có kiểm định trung gian**, và **Đồng bộ giá thị trường tự động**.

### 1.2. Phân quyền người dùng (RBAC)
| Vai trò | Quyền hạn chính |
| :--- | :--- |
| `GUEST` | Xem sản phẩm, lọc/tìm kiếm nâng cao, đọc Blog, xem hướng dẫn kiểm định, hỏi Chatbot. |
| `CUSTOMER` | Đăng ký/Đăng nhập (Email, OAuth2 Google/Facebook), quản lý sổ địa chỉ, Wishlist, giỏ hàng, đặt hàng/Pre-order, áp Voucher & PokéPoint, theo dõi đơn, yêu cầu đổi trả/hoàn tiền, đánh giá sản phẩm (đã mua), bình luận Blog, chat CSKH. |
| `STAFF_WAREHOUSE` | Xác nhận đơn, kiểm kho, ghi nhận checklist đóng gói chuẩn TCG, bàn giao vận chuyển, cập nhật mã vận đơn & trạng thái giao. |
| `STAFF_CSKH` | Quản lý phòng chat realtime với khách, xử lý yêu cầu đổi trả/khiếu nại, kiểm duyệt bình luận/đánh giá. |
| `ADMIN` | Toàn quyền: quản lý Catalog & import Pokémon TCG API, quản lý giá/tồn kho, cấu hình Voucher/Flash Sale/Pre-order, quản lý tài khoản/phân quyền, xem Dashboard thống kê doanh thu & tồn kho. |

---

## 2. Đặc tả nghiệp vụ cốt lõi (Bám sát thực tế Pokémon TCG)

### 2.1. Quản lý danh mục & Biến thể sản phẩm TCG (Catalog Domain)
Phân chia rõ **4 loại sản phẩm (`product_type`)**:
1. **`SINGLE` (Thẻ lẻ):** Mỗi thẻ có thông tin chuẩn hóa (Set/Expansion, Series/Era, Card Number, Rarity, Pokémon Type/Element, Artist). Biến thể (SKU) được xác định bởi tổ hợp:
   - `language`: `EN` (Tiếng Anh), `JP` (Tiếng Nhật), `CN`, `KR`...
   - `finish`: `NORMAL`, `REVERSE_HOLO`, `HOLO`, `FULL_ART`, `ALT_ART`...
   - `condition`: `NM` (Near Mint), `LP` (Lightly Played), `MP` (Moderately Played), `HP` (Heavily Played), `DMG` (Damaged).
2. **`SEALED` (Hàng nguyên seal):** Booster Pack, Booster Box, Elite Trainer Box (ETB), Tin, Collection Box. Có thông tin `releaseDate`, `packCount`, `language`.
3. **`GRADED` (Thẻ đã chấm điểm - Slabs):** Có thêm `gradingCompany` (`PSA`, `BGS`, `CGC`), `gradeScore` (ví dụ: `10`, `9.5`, `9`), `certNumber` (mã xác thực tra cứu trên hãng chấm điểm), ảnh chụp thật mặt trước/sau.
4. **`ACCESSORY` (Phụ kiện):** Sleeve, Toploader, Binder, Deck Box, Playmat.

> **Tích hợp tăng tốc nhập liệu:** Hỗ trợ Admin tra cứu và import metadata thẻ (tên, Set, số thứ tự, độ hiếm, ảnh gốc) trực tiếp từ **Pokémon TCG API (`pokemontcg.io`)**, sau đó Admin chỉ cần nhập giá bán, tình trạng và tồn kho.

### 2.2. Tìm kiếm & Lọc chuyên sâu (Discovery)
- **Autocomplete tìm kiếm realtime:** Gợi ý theo tên Pokémon, mã thẻ (VD: `Charizard 199/165`), tên Set (VD: `151`, `Prismatic Evolutions`).
- **Bộ lọc đa tiêu chí (Faceted Search):** Loại sản phẩm, Set/Series, Ngôn ngữ, Độ hiếm (`Common`, `Holo Rare`, `EX`, `Illustration Rare`, `Special Illustration Rare`, `Hyper Rare`...), Tình trạng (`NM/LP/...`), Hãng chấm điểm & Điểm số, Khoảng giá, Trạng thái hàng (Có sẵn / Pre-order).
- **So sánh sản phẩm & Danh sách yêu thích (Wishlist):** So sánh thông số/giá giữa các phiên bản (EN vs JP, Raw NM vs PSA 10).

### 2.3. Tồn kho & Giữ chỗ chống bán trùng (Inventory & Concurrency)
Thẻ hiếm hoặc thẻ Graded thường chỉ có **tồn kho = 1**, nên nghiệp vụ kho phải cực chặt:
- **Optimistic Locking (`@Version`):** Chống race condition khi nhiều khách đặt cùng 1 SKU cuối cùng.
- **Stock Reservation (Giữ chỗ tạm thời):**
  - Khi khách bấm thanh toán Online (VietQR/MoMo), hệ thống chuyển `quantity` từ `available_stock` sang `reserved_stock` trong **15 phút**.
  - Thanh toán thành công → trừ hẳn tồn kho.
  - Thanh toán thất bại hoặc quá 15 phút (Scheduled Job quét đơn quá hạn) → tự động hủy đơn và nhả tồn kho về `available_stock`.
- **Cảnh báo tồn kho thấp:** Thông báo trên Admin khi phụ kiện/Sealed dưới ngưỡng tối thiểu.

### 2.4. Luồng đơn hàng, Pre-order & Đóng gói chuẩn TCG
- **State Machine chặt chẽ:**
  ```text
  PENDING_PAYMENT ──(Thanh toán OK)──► PENDING_CONFIRM ──(Xác nhận)──► CONFIRMED
         │                                    │                            │
   (Hết hạn/Hủy)                        (Khách/Shop hủy)              (Đóng gói)
         ▼                                    ▼                            ▼
     CANCELLED                            CANCELLED                     PACKING
                                                                           │
                                                                    (Bàn giao ĐVVC)
                                                                           ▼
                                                                       SHIPPING
                                                                           │
                                                                    (Giao thành công)
                                                                           ▼
  REFUNDED ◄── RETURN_APPROVED ◄── RETURN_REQUESTED ◄── DELIVERED ──► COMPLETED
                                         │
                                  (Từ chối đổi trả)
                                         ▼
                                  RETURN_REJECTED
  ```
- **Nghiệp vụ Pre-order (Đặt trước Set mới):**
  - Đánh dấu SKU là `isPreorder = true`, có `expectedReleaseDate` và `preorderLimit`.
  - Chặn trộn lẫn hoặc tự động cảnh báo tách đơn nếu giỏ hàng có cả hàng có sẵn và hàng Pre-order.
- **Nghiệp vụ Đóng gói & Giao nhận:**
  - Chọn hình thức giao hàng theo khu vực (Giao tiêu chuẩn qua ĐVVC: GHN/GHTK/J&T/Viettel Post; Giao hỏa tốc nội thành).
  - Màn hình nhân viên kho có **Checklist đóng gói chuẩn TCG** (Sleeve → Toploader → Bìa cứng kẹp 2 mặt → Túi chống nước/xốp hơi) và trường nhập mã vận đơn + link ảnh/video đóng gói để đối chiếu khi có khiếu nại.
  - Tự động gửi **Email thông báo** kèm hóa đơn PDF ở các mốc quan trọng (`CONFIRMED`, `SHIPPING`, `DELIVERED`, `CANCELLED`, `REFUNDED`).

### 2.5. Thanh toán & Kiểm soát rủi ro (Payment)
- **Phương thức hỗ trợ:**
  1. **COD (Thanh toán khi nhận hàng):** Có rule cấu hình **giới hạn giá trị tối đa cho COD** (ví dụ: đơn > 3.000.000đ bắt buộc thanh toán trước để tránh rủi ro bom hàng thẻ giá trị cao).
  2. **Chuyển khoản VietQR (PayOS / SePay):** Sinh mã QR động kèm nội dung chuyển khoản duy nhất, xử lý **Webhook tự động** xác nhận thanh toán (có kiểm tra chữ ký + Idempotency tránh xử lý trùng).
  3. **Ví điện tử (MoMo / VNPay Sandbox):** Minh họa luồng thanh toán cổng điện tử chuẩn (thành công / thất bại / thử lại giữ nguyên giỏ hàng).
- **Lịch sử giao dịch thanh toán:** Lưu đầy đủ `payment_transactions` (mã giao dịch cổng, trạng thái, payload phản hồi, thời gian đối soát).

### 2.6. Khuyến mãi, Giảm giá đa tầng & Loyalty (Marketing Engine)
- **Hệ thống Voucher:**
  - Kiểu giảm: `FIXED_AMOUNT`, `PERCENTAGE` (có `maxDiscountAmount` áp trần), `FREE_SHIPPING`.
  - Điều kiện chặt chẽ: `isActive`, `startDate <= now <= endDate`, `usedCount < usageLimit`, giới hạn lượt dùng mỗi user (`perUserLimit`), `minOrderAmount`, phạm vi áp dụng (toàn shop / theo danh mục / theo Set).
  - Kho Voucher cho khách lưu và chọn nhanh tại giỏ hàng (tự động ẩn/disable và giải thích lý do nếu đơn chưa đủ điều kiện).
- **Hệ thống điểm thưởng (`PokéPoint`) theo mô hình Sổ cái (Transaction Ledger):**
  - Mọi biến động điểm đều ghi thành bản ghi giao dịch (`EARN_ORDER` ~1% giá trị đơn hoàn tất, `EARN_CHECKIN` điểm danh hằng ngày theo streak 7 ngày, `EARN_REVIEW` thưởng thêm khi đánh giá kèm ảnh/video, `SPEND_ORDER`, `REFUND_ROLLBACK`).
  - Quy đổi minh bạch khi checkout (VD: `1 PokéPoint = 1 VNĐ`, giới hạn tối đa % giá trị đơn được trừ bằng điểm).
  - Hoàn lại điểm & lượt voucher nếu đơn hàng bị hủy trước khi giao.
- **Chiến lược Stack ưu đãi minh bạch:**
  $$\text{Tổng thanh toán} = (\text{Tạm tính} - \text{Voucher giảm giá} - \text{PokéPoint}) + \max(0, \text{Phí ship} - \text{Voucher Freeship})$$
- **Flash Sale:** Tổ chức theo khung giờ (`ACTIVE` / `UPCOMING`), giới hạn `flashSaleStock` và `maxPerUser`, hiển thị thanh tiến độ đã bán và đồng hồ đếm ngược.

### 2.7. Đổi trả, Hoàn tiền & Chống gian lận (After-sales)
- **Điều kiện chuẩn hóa:** Chỉ cho phép tạo yêu cầu trong vòng **7 ngày** kể từ `deliveredAt`, mỗi đơn hàng chỉ có tối đa 1 yêu cầu đang mở (chống spam/gửi trùng).
- **Minh chứng bắt buộc:** Form yêu cầu đổi trả bắt buộc tải lên ảnh/video mở hộp (unbox) và chọn lý do chuẩn hóa (`DAMAGED_IN_TRANSIT`, `WRONG_ITEM`, `CONDITION_MISMATCH`, `SUSPECTED_FAKE`).
- **Phương thức hoàn tiền:**
  - Hoàn tức thì vào **PokéPoint / Store Credit** (tạo động lực mua lại).
  - Hoàn qua **Chuyển khoản ngân hàng** (khách nhập STK, Admin duyệt và lưu mã giao dịch hoàn).
- **Đánh giá sản phẩm (Verified Purchase Only):** Chỉ khách hàng có đơn ở trạng thái `DELIVERED/COMPLETED` mới được đánh giá sản phẩm trong đơn đó (chống review ảo).

### 2.8. Nội dung (Blog SEO) & Chăm sóc khách hàng
- **Blog & Kiến thức TCG:**
  - Cấu trúc chuẩn SEO (`slug`, `metaTitle`, `metaDescription`, `excerpt`, `featuredImage`, `viewCount`, `status: DRAFT/PUBLISHED`).
  - Phân loại theo Category (Tin Set mới, Hướng dẫn chơi, Phân biệt thẻ thật/giả, Bảo quản thẻ) & Tags.
  - Gắn **Sản phẩm liên quan** ngay trong bài viết để chuyển đổi traffic sang đơn hàng.
  - Bình luận yêu cầu đăng nhập + cơ chế kiểm duyệt (`PENDING / APPROVED / HIDDEN`).
- **CSKH Realtime & AI Chatbot:**
  - **Livechat (WebSocket/STOMP):** Lưu lịch sử hội thoại, hỗ trợ gửi ảnh, cho phép nhân viên CSKH xem nhanh ngữ cảnh khách hàng (đơn hàng gần nhất).
  - **AI Chatbot:** Tư vấn chọn thẻ/hộp theo ngân sách, gợi ý sản phẩm có sẵn trong DB, trả lời FAQ về tình trạng thẻ (NM/LP là gì?) và chính sách đổi trả/vận chuyển, có nút chuyển tiếp sang nhân viên thật.

---

## 3. Kiến trúc hệ thống & Cấu trúc dự án

### 3.1. Kiến trúc tổng thể
Áp dụng **Modular Monolith** cho Backend (Spring Boot) kết hợp **Next.js App Router** cho Frontend:
```text
[Next.js Frontend (SSR/CSR)]  ──(HTTPS REST API + WebSocket)──►  [Spring Boot 3 API]
                                                                        │
                    ┌───────────────────────────────────────────────────┼──────────────────────┐
                    ▼                                                   ▼                      ▼
            [PostgreSQL DB]                                       [Redis Cache]       [External Services]
     (Entities, JSONB, Full-text)                            (Session/Rate-limit/     - Pokémon TCG API
                                                              Stock Lock/Cache)       - PayOS / MoMo
                                                                                      - Cloudinary
                                                                                      - SMTP Email
                                                                                      - LLM API (Chatbot)
```

### 3.2. Cấu trúc thư mục dự kiến
```text
pokemon-tcg-ecommerce/
├── docker-compose.yml              # PostgreSQL, Redis, Mailpit (test mail local)
├── backend/                        # Spring Boot 3 (Java 21, Maven/Gradle)
│   └── src/main/java/com/pokevault/
│       ├── common/                 # Exception, ApiResponse, Audit, Pagination, Security utils
│       ├── config/                 # Security, CORS, WebSocket, OpenAPI, Redis, Async
│       ├── modules/
│       │   ├── auth/               # User, Role, JWT, OAuth2, Address Book
│       │   ├── catalog/            # Product, CardMetadata, Variant, Set, Category, TCG API Sync
│       │   ├── inventory/          # Stock, StockReservation, InventoryLog
│       │   ├── cart/               # Cart, CartItem
│       │   ├── order/              # Order, OrderItem, OrderStatusHistory, PackingChecklist
│       │   ├── payment/            # PaymentTransaction, VietQR/PayOS, MoMo, Webhook
│       │   ├── promotion/          # Voucher, VoucherUsage, FlashSale, FlashSaleItem
│       │   ├── loyalty/            # PointAccount, PointTransaction (Ledger), DailyCheckin
│       │   ├── aftersales/         # ReturnRequest, RefundTransaction, ProductReview
│       │   ├── content/            # BlogPost, BlogCategory, BlogTag, BlogComment
│       │   ├── support/            # ChatRoom, ChatMessage (WebSocket), AiChatbotService
│       │   └── analytics/          # Dashboard KPIs (Revenue, AOV, Top Sets, Low Stock)
│       └── resources/
│           └── db/migration/       # Flyway SQL migrations (V1__init.sql, ...)
└── frontend/                       # Next.js 15+ (App Router, TypeScript, Tailwind CSS)
    └── src/
        ├── app/
        │   ├── (storefront)/       # Trang chủ, Danh sách thẻ, Chi tiết, Giỏ hàng, Checkout, Blog, Flash Sale
        │   ├── (account)/          # Hồ sơ, Sổ địa chỉ, Đơn hàng, Kho Voucher, PokéPoint, Đổi trả
        │   └── (admin)/            # Dashboard, Sản phẩm/Import TCG, Đơn hàng/Kho, Voucher, CSKH Chat, Blog
        ├── components/             # UI components, TCG Card badges (Rarity/Condition/Grade)
        ├── services/               # API client (Axios/Fetch + TanStack Query hooks)
        └── stores/                 # Zustand (Auth, Cart, Compare)
```

---

## 4. Thiết kế Cơ sở dữ liệu (Các nhóm bảng cốt lõi)

1. **Người dùng & Bảo mật:**
   - `users`, `roles`, `user_roles`, `refresh_tokens`, `user_addresses` (lưu nhiều địa chỉ giao hàng & địa chỉ mặc định — khắc phục hạn chế chưa lưu địa chỉ ở báo cáo Nhóm 4).
2. **Danh mục & Đặc thù TCG:**
   - `tcg_sets` (id, code, name, series, release_date, logo_url).
   - `products` (id, slug, name, product_type, set_id, description, base_image, is_active, is_preorder, expected_release_date).
   - `card_metadata` (product_id, card_number, rarity, supertype, subtypes, pokemon_type, hp, artist, external_api_id, extra_attributes JSONB).
   - `product_variants` (id, product_id, sku, language, finish, condition, grading_company, grade_score, cert_number, price, original_price, available_stock, reserved_stock, version `@Version`).
   - `product_images` (id, product_id, variant_id, url, image_type: `STOCK_ART`/`REAL_FRONT`/`REAL_BACK`).
3. **Giỏ hàng & Đơn hàng:**
   - `carts`, `cart_items`.
   - `orders` (id, order_code, user_id, status, payment_method, payment_status, shipping_method, shipping_carrier, tracking_code, receiver_snapshot JSONB, subtotal, voucher_discount, point_discount, shipping_fee, shipping_discount, grand_total, is_preorder, packing_proof_url, cancel_reason, created_at, confirmed_at, shipped_at, delivered_at).
   - `order_items` (id, order_id, variant_id, product_snapshot JSONB, quantity, unit_price, line_total).
   - `order_status_histories` (id, order_id, from_status, to_status, note, changed_by, created_at).
   - `stock_reservations` (id, order_id, variant_id, quantity, expires_at, status: `ACTIVE`/`COMMITTED`/`RELEASED`).
4. **Thanh toán, Khuyến mãi & Loyalty:**
   - `payment_transactions` (id, order_id, provider, external_tx_id, amount, status, idempotency_key, raw_response JSONB).
   - `vouchers`, `voucher_usages`, `user_vouchers`.
   - `flash_sales`, `flash_sale_items` (variant_id, sale_price, total_quota, sold_count, max_per_user).
   - `point_transactions` (id, user_id, type, amount, balance_after, reference_type, reference_id, note, created_at).
   - `daily_checkins` (user_id, checkin_date, streak_day, points_earned).
5. **Hậu mãi, Nội dung & CSKH:**
   - `return_requests` (id, order_id, user_id, reason_code, description, evidence_urls JSONB, refund_method, bank_info JSONB, status, admin_note).
   - `product_reviews` (id, product_id, order_item_id, user_id, rating, content, media_urls JSONB, status).
   - `blog_posts`, `blog_categories`, `blog_tags`, `blog_post_products`, `blog_comments`.
   - `chat_rooms`, `chat_messages`.

---

## 5. Lộ trình thực hiện chi tiết (6 tuần / 6 Sprint)

### Sprint 0 — Tuần 1: Phân tích, Thiết kế & Khởi tạo hạ tầng
- [x] Chốt danh sách nghiệp vụ, quy tắc chuyển trạng thái đơn hàng và công thức tính tiền.
- [x] Vẽ sơ đồ ERD hoàn chỉnh & viết script Flyway Migration (`V1__init_schema.sql`).
- [x] Thiết kế đặc tả REST API (OpenAPI/Swagger contract) và Wireframe các màn hình chính.
- [x] Khởi tạo project `backend/` (Spring Boot 3), `frontend/` (Next.js) và `docker-compose.yml` (PostgreSQL + Redis + Mailpit).

### Sprint 1 — Tuần 2: Xác thực & Catalog Pokémon TCG
- [x] Xây dựng Auth: Đăng ký, Đăng nhập JWT (Access + Refresh Token), OAuth2 Google/Facebook callback, Sổ địa chỉ.
- [x] Xây dựng Catalog TCG: CRUD Set, Product, CardMetadata, ProductVariant (SKU), quản lý ảnh sản phẩm.
- [x] Tích hợp công cụ **Import thẻ từ Pokémon TCG API** cho Admin để tạo nhanh bộ dữ liệu chuẩn đẹp.
- [x] Xây dựng UI Storefront: Trang chủ, Danh sách sản phẩm với **bộ lọc TCG nâng cao**, Autocomplete tìm kiếm, Trang chi tiết sản phẩm (chọn Condition/Language/Grade đổi giá realtime), Wishlist & So sánh.

### Sprint 2 — Tuần 3: Giỏ hàng, Tồn kho, Thanh toán & Vận hành đơn hàng
- [x] Giỏ hàng đồng bộ DB (cảnh báo thay đổi giá/tồn kho), cảnh báo trộn lẫn hàng Pre-order.
- [x] Cơ chế **Stock Reservation (15 phút)** + `@Version` Optimistic Locking + Scheduled Job tự nhả tồn kho đơn quá hạn thanh toán.
- [x] Tích hợp thanh toán: COD (có hạn mức tối đa 3.000.000đ & chặn Pre-order), VietQR + Webhook Idempotency + mô phỏng thành công/thất bại cho demo.
- [x] Quản lý đơn hàng phía Admin/Kho: chuyển trạng thái theo State Machine, checklist đóng gói TCG 4 lớp, nhập mã vận đơn, gửi Email thông báo + xuất hóa đơn PDF tự động.
- [x] Màn hình Lịch sử đơn hàng & Timeline theo dõi trạng thái phía khách hàng.

### Sprint 3 — Tuần 4: Promotion Engine, Flash Sale & Loyalty (PokéPoint)
- [x] Quản trị Voucher & Kho Voucher phía khách hàng (validate đầy đủ điều kiện & `perUserLimit`).
- [x] Xây dựng **PokéPoint Ledger**: Check-in hằng ngày (streak 7 ngày), thưởng hoàn tất đơn, tiêu điểm khi checkout, tự động hoàn điểm/voucher khi hủy đơn.
- [x] Hoàn thiện **Stack ưu đãi đa tầng** (Voucher + PokéPoint + Freeship) hiển thị minh bạch từng dòng.
- [x] Xây dựng Flash Sale (khung giờ `ACTIVE`/`UPCOMING`, thanh tiến độ, giới hạn suất & `maxPerUser`).

### Sprint 4 — Tuần 5: Hậu mãi, Blog SEO & CSKH Realtime / AI
- [x] Luồng **Đổi trả / Hoàn tiền trực tuyến**: kiểm tra điều kiện 7 ngày, bắt buộc video unbox, chống gửi trùng, Admin duyệt & hoàn tiền (PokéPoint hoặc Chuyển khoản).
- [x] Đánh giá sản phẩm (chỉ Verified Purchase), thưởng PokéPoint cho review kèm ảnh/video.
- [x] Hệ thống **Blog SEO** (Category/Tags, gắn sản phẩm liên quan trong bài, bình luận có kiểm duyệt Pre/Post-moderation).
- [x] **Livechat WebSocket (STOMP) + REST** giữa khách hàng và CSKH + **AI Chatbot** gợi ý thẻ & giải đáp chính sách.

### Sprint 5 — Tuần 6: Dashboard, Kiểm thử nghiệp vụ & Deploy
- [x] Dashboard Admin: Doanh thu theo ngày/tháng, AOV, tỷ lệ hủy/hoàn trả, Top Set/Thẻ bán chạy, cảnh báo tồn kho thấp.
- [x] Kiểm thử toàn diện các kịch bản nghiệp vụ & edge cases (5/5 Integration Tests PASS).
- [x] Seed bộ dữ liệu demo thực tế (đầy đủ Singles, Sealed, Graded PSA 10, Pre-order, Accessories, Voucher, Flash Sale, Blog).
- [ ] Deploy demo lên Cloud (Vercel + Railway/Render/VPS) khi chuẩn bị bảo vệ.

---

## 6. Kiến trúc sẵn sàng mở rộng (Future Roadmap Hooks)

Các thiết kế đã được chuẩn bị sẵn để nâng cấp sau khi hoàn thành đồ án mà không phải viết lại lõi:
1. **Buylist / Trade-in (Thu cũ – Đổi mới):** Bảng `product_variants` đã chuẩn hóa theo `language + finish + condition`, dễ dàng thêm bảng `buylist_offers` và `trade_in_requests` quy đổi trực tiếp vào sổ cái `point_transactions` (Store Credit).
2. **Marketplace ký gửi có kiểm định:** Thêm cột `seller_id` (nullable, mặc định là kho của sàn) vào `product_variants` và thêm bước `AUTHENTICATING` vào `order_status_histories`.
3. **Price Tracker (Đồng bộ giá thị trường):** Trường `external_api_id` trong `card_metadata` cho phép chạy Batch Job cập nhật giá tham chiếu hàng ngày từ TCGplayer / PriceCharting và vẽ biểu đồ lịch sử giá thẻ.
4. **Deck Builder:** Dựa trên `card_metadata`, người chơi có thể tạo danh sách 60 lá bài và hệ thống tự động tìm các `product_variants` đang có sẵn để thêm vào giỏ hàng chỉ bằng 1 nút bấm.

---

## 7. Tiêu chí nghiệm thu nghiệp vụ (Acceptance Test Checklist)

Để đảm bảo nghiệp vụ vững chắc khi demo/bảo vệ, hệ thống bắt buộc vượt qua các ca kiểm thử sau:
- [x] **Chống oversell thẻ hiếm:** 2 tài khoản cùng bấm mua 1 thẻ PSA 10 (`available_stock = 1`) tại cùng thời điểm → chỉ 1 đơn thành công, đơn còn lại báo hết hàng.
- [x] **Nhả tồn kho tự động:** Tạo đơn thanh toán VietQR rồi không chuyển khoản → sau 15 phút đơn tự chuyển `CANCELLED` và `available_stock` tăng lại đúng số lượng.
- [x] **Idempotency Webhook:** Gửi trùng lặp webhook thanh toán thành công từ cổng VietQR 2 lần → đơn hàng chỉ xác nhận 1 lần, không cộng trùng điểm hay gửi trùng mail.
- [x] **Rollback ưu đãi khi hủy đơn:** Khách dùng Voucher + PokéPoint đặt đơn rồi hủy khi đang `PENDING_CONFIRM` → lượt dùng Voucher và số dư PokéPoint được hoàn lại đầy đủ (có ghi log trong Ledger).
- [x] **Giới hạn COD:** Giỏ hàng vượt ngưỡng cho phép COD → nút chọn COD tự động bị khóa kèm thông báo lý do.
- [x] **Chống lạm dụng Flash Sale & Voucher:** Không thể mua vượt `maxPerUser` trong Flash Sale; không thể áp Voucher hết hạn, hết lượt hoặc chưa đạt `minOrderAmount`.
- [x] **Hậu mãi chặt chẽ:** Không thể đánh giá sản phẩm chưa mua; không thể gửi yêu cầu đổi trả cho đơn chưa `DELIVERED` hoặc quá 7 ngày; không thể tạo 2 yêu cầu đổi trả cùng lúc cho 1 đơn.
