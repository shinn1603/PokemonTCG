# PokéVault — Website Thương Mại Điện Tử Bán Thẻ Pokémon TCG

Dự án xây dựng nền tảng thương mại điện tử chuyên biệt cho ngành sưu tầm và giao dịch thẻ bài **Pokémon TCG** theo kiến trúc **Modular Monolith** (Spring Boot 3 + Next.js + PostgreSQL), tập trung tối ưu nghiệp vụ thực tế và thiết kế sẵn khả năng mở rộng.

## Công nghệ sử dụng
- **Backend:** Java 21 (compile release 21), Spring Boot 3.4.5, Spring Security (JWT + RBAC), Spring Data JPA, Flyway Migration, WebSocket (STOMP), OpenPDF (Xuất hóa đơn PDF), Spring Mail, Swagger/OpenAPI 3.
- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons.
- **Database & Hạ tầng:** PostgreSQL 16 + Redis 7 + Mailpit (`docker-compose.yml`), kèm profile `local` (H2 PostgreSQL compatibility mode) để chạy thử ngay không cần cài Docker.

## Các điểm nổi bật về nghiệp vụ Pokémon TCG & TMĐT
1. **Catalog chuyên sâu TCG:** 4 dòng hàng (`SINGLE`, `SEALED`, `GRADED`, `ACCESSORY`), biến thể `Language × Finish × Condition/Grade`, tra cứu xác thực Cert Number (PSA/BGS/CGC), lọc đa tiêu chí, Autocomplete, So sánh sản phẩm & **Import trực tiếp từ Pokémon TCG API (`pokemontcg.io`)**.
2. **Chống oversell thẻ hiếm (Stock Reservation + Optimistic Locking):** Giữ chỗ tồn kho 15 phút khi thanh toán Online, `@Version` chống bán trùng thẻ độc bản PSA 10 (`stock = 1`), Scheduled Job tự động hủy đơn quá hạn & nhả kho.
3. **Order State Machine & Đóng gói chuẩn TCG:** Kiểm soát chặt chẽ chuyển trạng thái đơn hàng, Checklist đóng gói 4 lớp (Sleeve → Toploader → Bìa cứng → Xốp hơi), hỗ trợ Pre-order Set mới, xuất hóa đơn PDF & thông báo Email.
4. **Thanh toán & Kiểm soát rủi ro:** Hạn mức COD (`≤ 3.000.000₫` và chặn COD cho Pre-order), sinh mã VietQR động + xử lý Webhook **Idempotency** (chống xác nhận trùng) + nút mô phỏng thanh toán cho demo.
5. **Khuyến mãi đa tầng & Loyalty Ledger:** Cộng dồn `Voucher giảm giá + Freeship + PokéPoint`, Flash Sale có `maxPerUser`, Sổ cái giao dịch `PokéPoint` (Check-in streak 7 ngày, thưởng review có ảnh/video, tự động hoàn điểm & lượt voucher khi hủy đơn).
6. **Hậu mãi, Blog SEO & CSKH:** Đổi trả 7 ngày bắt buộc video unbox (chống gửi trùng, hoàn PokéPoint tức thì hoặc Chuyển khoản), Đánh giá chỉ cho Verified Purchase, Blog gắn sản phẩm liên quan & kiểm duyệt bình luận, Trợ lý AI tìm thẻ theo tên/ngân sách + Livechat CSKH.

## Tài khoản Demo (tự động khởi tạo lần đầu)
| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| Khách hàng (50.000 PokéPoint) | `trainer@pokevault.vn` | `Trainer123!` |
| Quản trị viên (ADMIN) | `admin@pokevault.vn` | `Admin123!` |
| Nhân viên Kho (STAFF_WAREHOUSE) | `warehouse@pokevault.vn` | `Staff123!` |
| Nhân viên CSKH (STAFF_CSKH) | `cskh@pokevault.vn` | `Staff123!` |

## Hướng dẫn chạy dự án

### Cách 1: Chạy nhanh Local (không cần Docker/PostgreSQL)
1. **Chạy Backend (cổng 8080):**
   ```bash
   cd backend
   mvn package -DskipTests
   java -jar target/pokevault-backend.jar
   ```
   *(Hoặc trên Windows chỉ cần chạy `.\run.bat` trong thư mục `backend` — dùng `java -jar` với đường dẫn tương đối để tránh lỗi classpath khi thư mục có tiếng Việt có dấu trên Windows).*
   - Swagger UI: `http://localhost:8080/swagger-ui.html`
2. **Chạy Frontend (cổng 3000):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   - Mở trình duyệt: `http://localhost:3000`

### Cách 2: Chạy với PostgreSQL + Redis + Mailpit (Docker Compose)
```bash
docker compose up -d
cd backend
mvn package -DskipTests
java -jar target/pokevault-backend.jar --spring.profiles.active=postgres
```

### Chạy kiểm thử nghiệp vụ Backend
```bash
cd backend
mvn test
```
