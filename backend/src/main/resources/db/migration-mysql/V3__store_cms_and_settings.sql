-- ============================================================
-- V3: Store CMS, Dynamic Business Settings, Shipping Zones, Policies & Chatbot FAQs (MySQL 8.0)
-- ============================================================

CREATE TABLE store_settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value TEXT NOT NULL,
    value_type VARCHAR(20) NOT NULL DEFAULT 'STRING',
    group_name VARCHAR(50) NOT NULL,
    label VARCHAR(200) NOT NULL,
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE shipping_zones (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    province_name VARCHAR(120) NOT NULL UNIQUE,
    is_metro BOOLEAN NOT NULL DEFAULT FALSE,
    standard_fee DECIMAL(15, 2) NOT NULL DEFAULT 35000,
    standard_eta VARCHAR(80) NOT NULL DEFAULT '2 - 4 ngày',
    express_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    express_fee DECIMAL(15, 2) NOT NULL DEFAULT 0,
    express_eta VARCHAR(80),
    carriers_json TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE store_policies (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    content TEXT NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE support_faqs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    question VARCHAR(255) NOT NULL,
    keywords TEXT NOT NULL,
    answer TEXT NOT NULL,
    related_product_type VARCHAR(30),
    show_as_quick_prompt BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed Store Settings
INSERT INTO store_settings (setting_key, setting_value, value_type, group_name, label) VALUES
('store_name', 'PokéVault Store', 'STRING', 'BRAND', 'Tên cửa hàng đầy đủ'),
('brand_short', 'POKÉVAULT', 'STRING', 'BRAND', 'Tên thương hiệu ngắn (Logo)'),
('hotline', '0901 234 567', 'STRING', 'BRAND', 'Hotline hỗ trợ'),
('contact_email', 'contact@pokevault.vn', 'STRING', 'BRAND', 'Email liên hệ'),
('store_address', '01 Võ Văn Ngân, TP. Thủ Đức, TP. Hồ Chí Minh', 'STRING', 'BRAND', 'Địa chỉ cửa hàng'),
('store_city', 'TP. Hồ Chí Minh', 'STRING', 'BRAND', 'Thành phố hiển thị trên thanh trên cùng'),

('hero_title', 'Scarlet & Violet — 151 & Prismatic Evolutions', 'STRING', 'HERO', 'Tiêu đề chính Banner trang chủ'),
('hero_subtitle', 'Thẻ lẻ chính hãng, sản phẩm nguyên seal và thẻ chấm điểm PSA / CGC tra cứu mã chứng nhận trực tiếp.', 'TEXT', 'HERO', 'Mô tả phụ Banner trang chủ'),
('hero_product_slugs', 'charizard-ex-199-165-sv151,umbreon-vmax-215-203-psa-10,pikachu-ex-238-191-surging-sparks', 'STRING', 'HERO', 'Slug 3 sản phẩm nổi bật trên Banner (ngăn cách dấu phẩy)'),

('cod_max_amount', '3000000', 'NUMBER', 'BUSINESS', 'Hạn mức tối đa thanh toán COD (VNĐ)'),
('reservation_minutes', '15', 'NUMBER', 'BUSINESS', 'Thời gian giữ tồn kho đơn chuyển khoản (phút)'),
('return_window_days', '7', 'NUMBER', 'BUSINESS', 'Thời hạn gửi yêu cầu đổi trả sau khi giao (ngày)'),
('max_point_discount_percent', '50', 'NUMBER', 'BUSINESS', 'Tỷ lệ giảm tối đa bằng điểm thưởng (%)'),
('point_earn_rate', '0.01', 'DECIMAL', 'BUSINESS', 'Tỷ lệ hoàn điểm đơn hoàn tất (0.01 = 1%)'),
('review_base_points', '300', 'NUMBER', 'BUSINESS', 'Điểm thưởng đánh giá văn bản'),
('review_image_bonus_points', '300', 'NUMBER', 'BUSINESS', 'Điểm cộng thêm khi đính kèm hình ảnh'),
('review_video_bonus_points', '300', 'NUMBER', 'BUSINESS', 'Điểm cộng thêm khi đính kèm video'),
('weekly_checkin_rewards', '100,100,200,200,300,300,1000', 'STRING', 'BUSINESS', 'Lịch thưởng điểm danh 7 ngày (cách nhau dấu phẩy)'),

('vietqr_bank_id', 'MB', 'STRING', 'PAYMENT', 'Mã ngân hàng VietQR (VD: MB, VCB, TCB)'),
('vietqr_account_no', '0987654321', 'STRING', 'PAYMENT', 'Số tài khoản nhận chuyển khoản'),
('vietqr_account_name', 'POKEVAULT TCG STORE', 'STRING', 'PAYMENT', 'Tên chủ tài khoản ngân hàng'),

('packing_note_SINGLE', 'Thẻ lẻ được bọc sleeve, đặt trong toploader 35pt, cố định bìa cứng hai mặt và bọc chống sốc trước khi giao.', 'TEXT', 'PACKING', 'Quy cách đóng gói Thẻ lẻ (Singles)'),
('packing_note_GRADED', 'Slab được bọc túi chống trầy, đệm xốp hơi nhiều lớp và đóng hộp cứng riêng có tem niêm phong khi vận chuyển.', 'TEXT', 'PACKING', 'Quy cách đóng gói Thẻ Graded (PSA/BGS/CGC)'),
('packing_note_SEALED', 'Hộp và gói bài giữ nguyên seal nhà máy, bọc chống sốc và đóng thùng carton cứng bảo vệ góc hộp.', 'TEXT', 'PACKING', 'Quy cách đóng gói Hàng Sealed'),
('packing_note_ACCESSORY', 'Phụ kiện nguyên hộp hoặc bao bì gốc, đệm chống sốc và đóng thùng carton cứng trước khi bàn giao đơn vị vận chuyển.', 'TEXT', 'PACKING', 'Quy cách đóng gói Phụ kiện TCG');

-- Seed Shipping Zones (20 Provinces/Cities)
INSERT INTO shipping_zones (province_name, is_metro, standard_fee, standard_eta, express_enabled, express_fee, express_eta, carriers_json, sort_order, active) VALUES
('TP. Hồ Chí Minh', TRUE, 30000, '1 - 2 ngày', TRUE, 40000, '2 - 4 giờ', '["PokéVault Express Nội Thành","Ahamove","Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","J&T Express"]', 1, TRUE),
('Hà Nội', TRUE, 30000, '1 - 2 ngày', TRUE, 40000, '2 - 4 giờ', '["PokéVault Express Nội Thành","Ahamove","Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","J&T Express"]', 2, TRUE),
('Đà Nẵng', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 3, TRUE),
('Cần Thơ', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 4, TRUE),
('Hải Phòng', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 5, TRUE),
('Bình Dương', FALSE, 35000, '2 - 3 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 6, TRUE),
('Đồng Nai', FALSE, 35000, '2 - 3 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 7, TRUE),
('Bà Rịa - Vũng Tàu', FALSE, 35000, '2 - 3 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 8, TRUE),
('Khánh Hòa', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 9, TRUE),
('Thừa Thiên Huế', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 10, TRUE),
('Lâm Đồng', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 11, TRUE),
('Nghệ An', FALSE, 35000, '3 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 12, TRUE),
('Thanh Hóa', FALSE, 35000, '3 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 13, TRUE),
('Bắc Ninh', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 14, TRUE),
('Quảng Ninh', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 15, TRUE),
('Long An', FALSE, 35000, '2 - 3 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 16, TRUE),
('Tiền Giang', FALSE, 35000, '2 - 3 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 17, TRUE),
('Kiên Giang', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 18, TRUE),
('Đắk Lắk', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 19, TRUE),
('Bình Định', FALSE, 35000, '2 - 4 ngày', FALSE, 0, NULL, '["Giao Hàng Nhanh (GHN)","Giao Hàng Tiết Kiệm (GHTK)","Viettel Post","J&T Express"]', 20, TRUE);

-- Seed Store Policies
INSERT INTO store_policies (slug, title, content, sort_order, active) VALUES
('returns', 'Chính sách đổi trả & bảo hành chính hãng',
'Cam kết 100% sản phẩm Pokémon TCG chính hãng (bản Tiếng Anh / Tiếng Nhật). Thẻ Graded PSA / BGS / CGC có mã Cert tra cứu trực tuyến.
Hỗ trợ đổi trả và hoàn tiền trong vòng {returnWindowDays} ngày kể từ thời điểm đơn hàng giao thành công nếu sản phẩm bị hư hại khi vận chuyển, giao sai phiên bản/ngôn ngữ hoặc tình trạng không đúng mô tả.
Để đảm bảo quyền lợi minh bạch, khách hàng vui lòng cung cấp video mở hộp (unbox) liền mạch ngay khi nhận kiện hàng.
Tiền hoàn được xử lý linh hoạt qua ví điểm thưởng PokéPoint (1 điểm = 1₫, nhận ngay) hoặc chuyển khoản ngân hàng trong 1–3 ngày làm việc.',
1, TRUE),

('shipping', 'Chính sách giao hàng & quy cách đóng gói TCG',
'Thẻ lẻ (Singles): Bọc sleeve mềm, đặt trong toploader 35pt cứng, kẹp bìa carton hai mặt và bọc chống sốc trước khi đóng hộp.
Thẻ Graded (PSA/BGS/CGC): Bọc túi chống trầy slab, đệm xốp nhiều lớp và dán tem niêm phong bảo vệ.
Hàng Sealed (Booster Box / ETB): Giữ nguyên màng co nhà máy, chèn bảo vệ góc và đóng thùng carton cứng.
Vận chuyển tiêu chuẩn (GHN/GHTK/Viettel Post): 2–4 ngày toàn quốc. Giao hỏa tốc nội thành: 2–4 giờ tại các khu vực nội thành hỗ trợ.
Đối với giỏ hàng có cả hàng có sẵn và hàng đặt trước (Pre-order), bạn có thể tách chọn hàng có sẵn trong giỏ để nhận hàng sớm hơn.',
2, TRUE),

('payment', 'Chính sách thanh toán & giữ tồn kho',
'Thanh toán khi nhận hàng (COD): Áp dụng cho đơn hàng có sẵn với tổng giá trị từ {codMaxAmount} trở xuống.
Chuyển khoản VietQR / Ví MoMo: Bắt buộc cho đơn hàng trên {codMaxAmount} hoặc đơn có sản phẩm Pre-order. Hệ thống tự động giữ tồn kho {reservationMinutes} phút để hoàn tất thanh toán.
Mọi thao tác đặt hàng và xác nhận chuyển khoản đều được bảo vệ bằng mã OTP 6 chữ số gửi về email tài khoản.
Khi hủy đơn hàng hợp lệ, hệ thống tự động hoàn lại mã giảm giá, điểm thưởng đã dùng và tiền thanh toán (nếu đã chuyển khoản) vào ví điểm.',
3, TRUE),

('privacy', 'Chính sách bảo mật thông tin',
'Thông tin cá nhân, số điện thoại và địa chỉ giao hàng chỉ được sử dụng cho mục đích xác nhận đơn hàng, vận chuyển và chăm sóc sau bán hàng.
Mật khẩu tài khoản được mã hóa một chiều (BCrypt), xác thực OTP băm SHA-256 và phiên đăng nhập sử dụng cơ chế JWT có làm mới tự động.
Liên hệ hỗ trợ nhanh qua Hotline {hotline}, Email {contactEmail} hoặc khung Chat trực tuyến ở góc phải màn hình.',
4, TRUE);

-- Seed Support Chatbot FAQs
INSERT INTO support_faqs (question, keywords, answer, related_product_type, show_as_quick_prompt, sort_order, active) VALUES
('Chính sách giao hàng & COD', 'đổi trả,hoàn tiền,cod,ship,vận chuyển,giao hàng,bao lâu',
'Chính sách vận chuyển và đổi trả tại {storeName}:
- Hỗ trợ đổi trả trong {returnWindowDays} ngày với đơn có video mở hộp nếu giao sai hoặc hư hại.
- COD áp dụng cho đơn hàng có sẵn từ {codMaxAmount} trở xuống. Đơn trên {codMaxAmount} hoặc hàng đặt trước thanh toán qua VietQR (giữ hàng {reservationMinutes} phút).
- Nội thành TP.HCM và Hà Nội hỗ trợ giao hỏa tốc 2–4 giờ.',
NULL, TRUE, 1, TRUE),

('Phân biệt thẻ thật giả & đóng gói', 'thật,giả,chính hãng,đóng gói,cong,authentic,fake',
'Toàn bộ sản phẩm tại {storeName} đều là hàng chính hãng (Anh/Nhật). Thẻ lẻ được đóng gói gồm sleeve, toploader 35pt, bìa cứng hai mặt và chống sốc. Thẻ PSA/BGS/CGC có liên kết tra cứu mã chứng nhận trực tiếp trên trang chi tiết.',
NULL, TRUE, 2, TRUE),

('Tình trạng NM / LP là gì?', 'nm,lp,mp,hp,condition,tình trạng,psa,graded,slab',
'Phân loại tình trạng thẻ tại {storeName}:
- NM (Near Mint): Thẻ gần như mới, bề mặt và viền hầu như không trầy xước.
- LP (Lightly Played): Có vết xước nhỏ hoặc trắng mép nhẹ.
- MP/HP: Đã qua sử dụng rõ, phù hợp cho bộ bài thi đấu.
- Graded (PSA/BGS/CGC): Đã chấm điểm, niêm phong và có mã chứng nhận tra cứu.',
'GRADED', TRUE, 3, TRUE),

('Tìm thẻ dưới 500k', 'gợi ý rẻ,thẻ rẻ',
'Bạn có thể nhập trực tiếp ngân sách như "dưới 500k", "dưới 2 triệu" hoặc tên Pokémon để hệ thống lọc ngay sản phẩm còn hàng trong kho.',
NULL, TRUE, 4, TRUE);
