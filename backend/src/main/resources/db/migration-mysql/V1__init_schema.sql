-- ============================================================================
-- PokéVault TCG E-Commerce Platform - Core Schema (MySQL 8.0 InnoDB utf8mb4)
-- ============================================================================

-- 1. AUTH & USER MANAGEMENT
CREATE TABLE users (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(180) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(20),
    avatar_url      VARCHAR(500),
    oauth_provider  VARCHAR(30),
    oauth_id        VARCHAR(150),
    role            VARCHAR(30)  NOT NULL DEFAULT 'CUSTOMER',
    point_balance   BIGINT       NOT NULL DEFAULT 0,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE refresh_tokens (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT       NOT NULL,
    token       VARCHAR(512) NOT NULL UNIQUE,
    expires_at  DATETIME(6)  NOT NULL,
    revoked     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_addresses (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT       NOT NULL,
    receiver_name   VARCHAR(150) NOT NULL,
    phone           VARCHAR(20)  NOT NULL,
    province        VARCHAR(100) NOT NULL,
    district        VARCHAR(100) NOT NULL,
    ward            VARCHAR(100) NOT NULL,
    street_address  VARCHAR(255) NOT NULL,
    is_default      BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_user_addresses_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. TCG CATALOG & VARIANTS
CREATE TABLE tcg_sets (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    code            VARCHAR(50)  NOT NULL UNIQUE,
    name            VARCHAR(150) NOT NULL,
    series          VARCHAR(150) NOT NULL,
    release_date    DATE,
    total_cards     INT,
    logo_url        VARCHAR(500),
    symbol_url      VARCHAR(500),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE products (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug                    VARCHAR(220) NOT NULL UNIQUE,
    name                    VARCHAR(255) NOT NULL,
    product_type            VARCHAR(30)  NOT NULL,
    set_id                  BIGINT,
    short_description       VARCHAR(500),
    description             TEXT,
    base_image_url          VARCHAR(500),
    is_active               BOOLEAN      NOT NULL DEFAULT TRUE,
    is_featured             BOOLEAN      NOT NULL DEFAULT FALSE,
    is_preorder             BOOLEAN      NOT NULL DEFAULT FALSE,
    expected_release_date   DATE,
    pack_count              INT,
    sold_count              INT          NOT NULL DEFAULT 0,
    rating_avg              DECIMAL(3,2) NOT NULL DEFAULT 0.00,
    review_count            INT          NOT NULL DEFAULT 0,
    created_at              DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at              DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_products_set FOREIGN KEY (set_id) REFERENCES tcg_sets(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE card_metadata (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id          BIGINT       NOT NULL UNIQUE,
    card_number         VARCHAR(40),
    rarity              VARCHAR(80),
    supertype           VARCHAR(50),
    subtypes            VARCHAR(150),
    pokemon_type        VARCHAR(80),
    hp                  INT,
    artist              VARCHAR(150),
    regulation_mark     VARCHAR(20),
    external_api_id     VARCHAR(100),
    extra_attributes    TEXT,
    CONSTRAINT fk_card_metadata_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE product_variants (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id          BIGINT        NOT NULL,
    sku                 VARCHAR(100)  NOT NULL UNIQUE,
    language            VARCHAR(20)   NOT NULL DEFAULT 'EN',
    finish              VARCHAR(40)   NOT NULL DEFAULT 'NORMAL',
    card_condition      VARCHAR(20)   NOT NULL DEFAULT 'NM',
    grading_company     VARCHAR(20),
    grade_score         VARCHAR(15),
    cert_number         VARCHAR(60),
    price               DECIMAL(15,2) NOT NULL,
    original_price      DECIMAL(15,2),
    available_stock     INT           NOT NULL DEFAULT 0,
    reserved_stock      INT           NOT NULL DEFAULT 0,
    low_stock_threshold INT           NOT NULL DEFAULT 3,
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    seller_id           BIGINT,
    version             BIGINT        NOT NULL DEFAULT 0,
    created_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_product_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE product_images (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id  BIGINT       NOT NULL,
    variant_id  BIGINT,
    url         VARCHAR(500) NOT NULL,
    image_type  VARCHAR(30)  NOT NULL DEFAULT 'STOCK_ART',
    sort_order  INT          NOT NULL DEFAULT 0,
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_product_images_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE wishlist_items (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT      NOT NULL,
    product_id  BIGINT      NOT NULL,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_wishlist_user_product (user_id, product_id),
    CONSTRAINT fk_wishlist_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_wishlist_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. SHOPPING CART
CREATE TABLE carts (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT      NOT NULL UNIQUE,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE cart_items (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    cart_id     BIGINT      NOT NULL,
    variant_id  BIGINT      NOT NULL,
    quantity    INT         NOT NULL,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_cart_items_cart_variant (cart_id, variant_id),
    CONSTRAINT fk_cart_items_cart FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. PROMOTIONS & FLASH SALES
CREATE TABLE vouchers (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    code                    VARCHAR(50)   NOT NULL UNIQUE,
    title                   VARCHAR(180)  NOT NULL,
    description             VARCHAR(500),
    voucher_type            VARCHAR(30)   NOT NULL,
    scope_type              VARCHAR(30)   NOT NULL DEFAULT 'ALL',
    scope_value             VARCHAR(100),
    discount_value          DECIMAL(15,2) NOT NULL,
    max_discount_amount     DECIMAL(15,2),
    min_order_amount        DECIMAL(15,2) NOT NULL DEFAULT 0,
    usage_limit             INT           NOT NULL DEFAULT 100,
    used_count              INT           NOT NULL DEFAULT 0,
    per_user_limit          INT           NOT NULL DEFAULT 1,
    start_date              DATETIME(6)   NOT NULL,
    end_date                DATETIME(6)   NOT NULL,
    is_active               BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at              DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at              DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_vouchers (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT      NOT NULL,
    voucher_id  BIGINT      NOT NULL,
    saved_at    DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_user_vouchers_user_voucher (user_id, voucher_id),
    CONSTRAINT fk_user_vouchers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_user_vouchers_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE flash_sales (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(180) NOT NULL,
    description VARCHAR(500),
    start_time  DATETIME(6)  NOT NULL,
    end_time    DATETIME(6)  NOT NULL,
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE flash_sale_items (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    flash_sale_id   BIGINT        NOT NULL,
    variant_id      BIGINT        NOT NULL,
    sale_price      DECIMAL(15,2) NOT NULL,
    total_quota     INT           NOT NULL,
    sold_count      INT           NOT NULL DEFAULT 0,
    max_per_user    INT           NOT NULL DEFAULT 1,
    version         BIGINT        NOT NULL DEFAULT 0,
    UNIQUE KEY uk_flash_sale_items (flash_sale_id, variant_id),
    CONSTRAINT fk_flash_sale_items_sale FOREIGN KEY (flash_sale_id) REFERENCES flash_sales(id) ON DELETE CASCADE,
    CONSTRAINT fk_flash_sale_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. ORDERS, INVENTORY RESERVATION & PAYMENTS
CREATE TABLE orders (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_code              VARCHAR(40)   NOT NULL UNIQUE,
    user_id                 BIGINT        NOT NULL,
    status                  VARCHAR(30)   NOT NULL,
    payment_method          VARCHAR(30)   NOT NULL,
    payment_status          VARCHAR(30)   NOT NULL DEFAULT 'UNPAID',
    shipping_method         VARCHAR(30)   NOT NULL DEFAULT 'STANDARD',
    shipping_carrier        VARCHAR(80),
    tracking_code           VARCHAR(100),
    receiver_name           VARCHAR(150)  NOT NULL,
    receiver_phone          VARCHAR(20)   NOT NULL,
    shipping_province       VARCHAR(100)  NOT NULL,
    shipping_address_full   VARCHAR(500)  NOT NULL,
    customer_note           VARCHAR(500),
    subtotal                DECIMAL(15,2) NOT NULL,
    voucher_code            VARCHAR(50),
    voucher_discount        DECIMAL(15,2) NOT NULL DEFAULT 0,
    shipping_voucher_code   VARCHAR(50),
    shipping_fee            DECIMAL(15,2) NOT NULL DEFAULT 0,
    shipping_discount       DECIMAL(15,2) NOT NULL DEFAULT 0,
    points_used             BIGINT        NOT NULL DEFAULT 0,
    point_discount          DECIMAL(15,2) NOT NULL DEFAULT 0,
    grand_total             DECIMAL(15,2) NOT NULL,
    is_preorder             BOOLEAN       NOT NULL DEFAULT FALSE,
    expected_ship_date      DATE,
    packing_checklist_json  TEXT,
    packing_proof_url       VARCHAR(500),
    cancel_reason           VARCHAR(500),
    points_earned_awarded   BOOLEAN       NOT NULL DEFAULT FALSE,
    payment_expires_at      DATETIME(6),
    confirmed_at            DATETIME(6),
    shipped_at              DATETIME(6),
    delivered_at            DATETIME(6),
    completed_at            DATETIME(6),
    created_at              DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at              DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_items (
    id                      BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id                BIGINT        NOT NULL,
    product_id              BIGINT        NOT NULL,
    variant_id              BIGINT        NOT NULL,
    flash_sale_item_id      BIGINT,
    product_name            VARCHAR(255)  NOT NULL,
    product_slug            VARCHAR(220)  NOT NULL,
    product_image           VARCHAR(500),
    variant_summary         VARCHAR(255)  NOT NULL,
    sku                     VARCHAR(100)  NOT NULL,
    quantity                INT           NOT NULL,
    unit_price              DECIMAL(15,2) NOT NULL,
    line_total              DECIMAL(15,2) NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products(id),
    CONSTRAINT fk_order_items_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id),
    CONSTRAINT fk_order_items_fsi FOREIGN KEY (flash_sale_item_id) REFERENCES flash_sale_items(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE order_status_histories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT       NOT NULL,
    from_status VARCHAR(30),
    to_status   VARCHAR(30)  NOT NULL,
    note        VARCHAR(500),
    changed_by  VARCHAR(150),
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_order_histories_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE voucher_usages (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    voucher_id      BIGINT        NOT NULL,
    user_id         BIGINT        NOT NULL,
    order_id        BIGINT        NOT NULL,
    discount_amount DECIMAL(15,2) NOT NULL,
    status          VARCHAR(20)   NOT NULL DEFAULT 'USED',
    used_at         DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_voucher_usages_voucher FOREIGN KEY (voucher_id) REFERENCES vouchers(id),
    CONSTRAINT fk_voucher_usages_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_voucher_usages_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE stock_reservations (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT      NOT NULL,
    variant_id  BIGINT      NOT NULL,
    quantity    INT         NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    expires_at  DATETIME(6) NOT NULL,
    created_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at  DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_stock_res_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_res_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inventory_logs (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    variant_id      BIGINT       NOT NULL,
    change_type     VARCHAR(30)  NOT NULL,
    quantity_delta  INT          NOT NULL,
    reference_code  VARCHAR(80),
    note            VARCHAR(300),
    created_by      VARCHAR(150),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_inventory_logs_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payment_transactions (
    id               BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id         BIGINT        NOT NULL,
    provider         VARCHAR(30)   NOT NULL,
    external_tx_id   VARCHAR(120),
    idempotency_key  VARCHAR(150)  UNIQUE,
    amount           DECIMAL(15,2) NOT NULL,
    status           VARCHAR(30)   NOT NULL DEFAULT 'PENDING',
    qr_url           VARCHAR(1000),
    transfer_content VARCHAR(200),
    raw_payload      TEXT,
    paid_at          DATETIME(6),
    created_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at       DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_payment_tx_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. LOYALTY LEDGER (POKÉPOINT)
CREATE TABLE point_transactions (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT       NOT NULL,
    tx_type         VARCHAR(30)  NOT NULL,
    amount          BIGINT       NOT NULL,
    balance_after   BIGINT       NOT NULL,
    reference_type  VARCHAR(40),
    reference_id    VARCHAR(80),
    note            VARCHAR(300),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_point_tx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE daily_checkins (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT      NOT NULL,
    checkin_date    DATE        NOT NULL,
    streak_day      INT         NOT NULL,
    points_earned   BIGINT      NOT NULL,
    created_at      DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    UNIQUE KEY uk_daily_checkins_user_date (user_id, checkin_date),
    CONSTRAINT fk_daily_checkins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. AFTERSALES (RETURN/REFUND & VERIFIED REVIEWS)
CREATE TABLE return_requests (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id            BIGINT        NOT NULL,
    user_id             BIGINT        NOT NULL,
    reason_code         VARCHAR(50)   NOT NULL,
    description         TEXT          NOT NULL,
    evidence_urls_json  TEXT          NOT NULL,
    refund_method       VARCHAR(30)   NOT NULL,
    bank_name           VARCHAR(120),
    bank_account_no     VARCHAR(60),
    bank_account_holder VARCHAR(150),
    refund_amount       DECIMAL(15,2) NOT NULL,
    refund_tx_ref       VARCHAR(120),
    status              VARCHAR(30)   NOT NULL DEFAULT 'PENDING',
    admin_note          VARCHAR(500),
    processed_by        VARCHAR(150),
    created_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_return_requests_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_return_requests_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE product_reviews (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    product_id          BIGINT      NOT NULL,
    order_item_id       BIGINT      NOT NULL UNIQUE,
    user_id             BIGINT      NOT NULL,
    rating              INT         NOT NULL,
    content             TEXT        NOT NULL,
    image_urls_json     TEXT,
    video_url           VARCHAR(500),
    points_awarded      BIGINT      NOT NULL DEFAULT 0,
    status              VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    created_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_product_reviews_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_product_reviews_order_item FOREIGN KEY (order_item_id) REFERENCES order_items(id) ON DELETE CASCADE,
    CONSTRAINT fk_product_reviews_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. CONTENT MARKETING (BLOG SEO & MODERATION)
CREATE TABLE blog_categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug        VARCHAR(120) NOT NULL UNIQUE,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(300)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blog_posts (
    id                  BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug                VARCHAR(220) NOT NULL UNIQUE,
    title               VARCHAR(255) NOT NULL,
    excerpt             VARCHAR(500),
    content             TEXT         NOT NULL,
    featured_image_url  VARCHAR(500),
    meta_title          VARCHAR(255),
    meta_description    VARCHAR(500),
    category_id         BIGINT,
    author_id           BIGINT       NOT NULL,
    tags_csv            VARCHAR(300),
    status              VARCHAR(20)  NOT NULL DEFAULT 'PUBLISHED',
    view_count          BIGINT       NOT NULL DEFAULT 0,
    published_at        DATETIME(6),
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_blog_posts_cat FOREIGN KEY (category_id) REFERENCES blog_categories(id),
    CONSTRAINT fk_blog_posts_author FOREIGN KEY (author_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blog_post_products (
    blog_post_id BIGINT NOT NULL,
    product_id   BIGINT NOT NULL,
    PRIMARY KEY (blog_post_id, product_id),
    CONSTRAINT fk_blog_post_products_post FOREIGN KEY (blog_post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
    CONSTRAINT fk_blog_post_products_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE blog_comments (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    blog_post_id    BIGINT       NOT NULL,
    user_id         BIGINT       NOT NULL,
    content         TEXT         NOT NULL,
    status          VARCHAR(20)  NOT NULL DEFAULT 'APPROVED',
    moderation_note VARCHAR(300),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_blog_comments_post FOREIGN KEY (blog_post_id) REFERENCES blog_posts(id) ON DELETE CASCADE,
    CONSTRAINT fk_blog_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. CUSTOMER SUPPORT (LIVECHAT)
CREATE TABLE chat_rooms (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id     BIGINT       NOT NULL,
    assigned_staff  BIGINT,
    subject         VARCHAR(200),
    status          VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    last_message_at DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    created_at      DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_chat_rooms_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_rooms_staff FOREIGN KEY (assigned_staff) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE chat_messages (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    room_id     BIGINT       NOT NULL,
    sender_id   BIGINT       NOT NULL,
    sender_role VARCHAR(30)  NOT NULL,
    content     TEXT         NOT NULL,
    image_url   VARCHAR(500),
    is_read     BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_chat_messages_room FOREIGN KEY (room_id) REFERENCES chat_rooms(id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- INDEXES FOR PERFORMANCE
CREATE INDEX idx_products_type ON products(product_type);
CREATE INDEX idx_products_set ON products(set_id);
CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_variants_price ON product_variants(price);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_reservations_status_exp ON stock_reservations(status, expires_at);
CREATE INDEX idx_point_tx_user ON point_transactions(user_id);
CREATE INDEX idx_blog_posts_status ON blog_posts(status);
CREATE INDEX idx_chat_messages_room ON chat_messages(room_id);
