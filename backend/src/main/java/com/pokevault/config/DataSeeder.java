package com.pokevault.config;

import com.pokevault.modules.auth.RoleName;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserAddress;
import com.pokevault.modules.auth.UserAddressRepository;
import com.pokevault.modules.auth.UserRepository;
import com.pokevault.modules.catalog.*;
import com.pokevault.modules.content.BlogCategory;
import com.pokevault.modules.content.BlogPost;
import com.pokevault.modules.loyalty.LoyaltyService;
import com.pokevault.modules.promotion.FlashSale;
import com.pokevault.modules.promotion.FlashSaleItem;
import com.pokevault.modules.promotion.FlashSaleRepository;
import com.pokevault.modules.promotion.Voucher;
import com.pokevault.modules.promotion.VoucherRepository;
import jakarta.persistence.EntityManager;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final UserRepository userRepository;
    private final UserAddressRepository addressRepository;
    private final TcgSetRepository setRepository;
    private final ProductRepository productRepository;
    private final VoucherRepository voucherRepository;
    private final FlashSaleRepository flashSaleRepository;
    private final LoyaltyService loyaltyService;
    private final PasswordEncoder passwordEncoder;
    private final EntityManager em;

    public DataSeeder(UserRepository userRepository,
                      UserAddressRepository addressRepository,
                      TcgSetRepository setRepository,
                      ProductRepository productRepository,
                      VoucherRepository voucherRepository,
                      FlashSaleRepository flashSaleRepository,
                      LoyaltyService loyaltyService,
                      PasswordEncoder passwordEncoder,
                      EntityManager em) {
        this.userRepository = userRepository;
        this.addressRepository = addressRepository;
        this.setRepository = setRepository;
        this.productRepository = productRepository;
        this.voucherRepository = voucherRepository;
        this.flashSaleRepository = flashSaleRepository;
        this.loyaltyService = loyaltyService;
        this.passwordEncoder = passwordEncoder;
        this.em = em;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            seedExpandedCatalogIfMissing();
            return;
        }
        log.info("Seeding initial PokéVault TCG dataset...");

        // 1. Users (Demo Accounts)
        User admin = createUser("admin@pokevault.vn", "Admin123!", "Quản lý cửa hàng", "0901234567", RoleName.ADMIN);
        createUser("warehouse@pokevault.vn", "Staff123!", "Minh Tuấn (Kho)", "0902234567", RoleName.STAFF_WAREHOUSE);
        createUser("cskh@pokevault.vn", "Staff123!", "Thảo Linh (CSKH)", "0903234567", RoleName.STAFF_CSKH);
        User customer = createUser("trainer@pokevault.vn", "Trainer123!", "Hoàng Minh", "0909888777", RoleName.CUSTOMER);

        // Give demo customer initial PokéPoint via Ledger
        loyaltyService.creditPoints(customer.getId(), 50_000L, "ADMIN_ADJUST", "WELCOME", "NEW_MEMBER", "Tặng điểm thành viên mới");

        // Demo Address Book
        UserAddress addr1 = new UserAddress();
        addr1.setUser(customer);
        addr1.setReceiverName("Hoàng Minh");
        addr1.setPhone("0909888777");
        addr1.setProvince("TP. Hồ Chí Minh");
        addr1.setDistrict("TP. Thủ Đức");
        addr1.setWard("Phường Linh Chiểu");
        addr1.setStreetAddress("01 Võ Văn Ngân");
        addr1.setIsDefault(true);
        addressRepository.save(addr1);

        // 2. TCG Sets
        TcgSet set151 = createSet("SV3PT5", "Scarlet & Violet — 151", "Scarlet & Violet", LocalDate.of(2023, 9, 22), 207,
                "https://images.pokemontcg.io/sv3pt5/logo.png", "https://images.pokemontcg.io/sv3pt5/symbol.png");
        TcgSet setPrismatic = createSet("SV8PT5", "Prismatic Evolutions", "Scarlet & Violet", LocalDate.of(2025, 1, 17), 180,
                "https://images.pokemontcg.io/sv8pt5/logo.png", "https://images.pokemontcg.io/sv8pt5/symbol.png");
        TcgSet setEvolving = createSet("SWSH7", "Evolving Skies", "Sword & Shield", LocalDate.of(2021, 8, 27), 237,
                "https://images.pokemontcg.io/swsh7/logo.png", "https://images.pokemontcg.io/swsh7/symbol.png");
        TcgSet setCrown = createSet("SWSH12PT5", "Crown Zenith", "Sword & Shield", LocalDate.of(2023, 1, 20), 230,
                "https://images.pokemontcg.io/swsh12pt5/logo.png", "https://images.pokemontcg.io/swsh12pt5/symbol.png");
        TcgSet setSurging = createSet("SV8", "Surging Sparks", "Scarlet & Violet", LocalDate.of(2024, 11, 8), 252,
                "https://images.pokemontcg.io/sv8/logo.png", "https://images.pokemontcg.io/sv8/symbol.png");

        // 3. Products across 4 TCG Categories
        // SINGLES
        Product charizard151 = createSingle("charizard-ex-199-165-sv151", "Charizard ex #199/165 (SIR)", set151,
                "Thẻ Chase biểu tượng của bộ Scarlet & Violet 151, thiết kế full art tuyệt đẹp.",
                "https://images.pokemontcg.io/sv3pt5/199_hires.png", true, 42,
                "199/165", "Special Illustration Rare", "Pokémon", "Stage 2, ex", "Fire", 330, "miki kudo", "sv3pt5-199",
                List.of(
                        variant("SV151-199-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 4_250_000, 4_600_000, 4),
                        variant("SV151-199-EN-LP", "EN", "ALT_ART", "LP", null, null, null, 3_650_000, 4_000_000, 2),
                        variant("SV151-199-JP-NM", "JP", "ALT_ART", "NM", null, null, null, 3_400_000, 3_750_000, 3)
                ));

        Product pikachuSurging = createSingle("pikachu-ex-238-191-surging-sparks", "Pikachu ex #238/191 (SIR)", setSurging,
                "Thẻ Tera Stellar Pikachu ex đỉnh cao trong bộ Surging Sparks, sức hút sưu tầm cực lớn.",
                "https://images.pokemontcg.io/sv8/238_hires.png", true, 31,
                "238/191", "Special Illustration Rare", "Pokémon", "Basic, Tera, ex", "Lightning", 200, "GIDORA", "sv8-238",
                List.of(
                        variant("SV8-238-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 6_900_000, 7_400_000, 2),
                        variant("SV8-238-JP-NM", "JP", "ALT_ART", "NM", null, null, null, 4_500_000, 4_900_000, 3)
                ));

        Product mew151 = createSingle("mew-ex-151-165-sv151", "Mew ex #151/165 (Double Rare)", set151,
                "Lá bài siêu đa dụng trong các bộ bài thi đấu Standard (Ability Restart rút thêm bài).",
                "https://images.pokemontcg.io/sv3pt5/151_hires.png", false, 85,
                "151/165", "Double Rare", "Pokémon", "Basic, ex", "Psychic", 180, "aky CG Works", "sv3pt5-151",
                List.of(
                        variant("SV151-151-EN-NM", "EN", "HOLO", "NM", null, null, null, 240_000, 290_000, 18),
                        variant("SV151-151-EN-LP", "EN", "HOLO", "LP", null, null, null, 195_000, 240_000, 10)
                ));

        Product giratinaCrown = createSingle("giratina-vstar-gg69-crown-zenith", "Giratina VSTAR #GG69/GG70 (Gold)", setCrown,
                "Thẻ Gold Secret Rare nằm trong bộ tứ huyền thoại Galarian Gallery của Crown Zenith.",
                "https://images.pokemontcg.io/swsh12pt5gg/GG69_hires.png", true, 24,
                "GG69/GG70", "Hyper Rare", "Pokémon", "VSTAR", "Dragon", 280, "AKIRA EGAWA", "swsh12pt5gg-GG69",
                List.of(
                        variant("CZ-GG69-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 2_850_000, 3_100_000, 5),
                        variant("CZ-GG69-JP-NM", "JP", "FULL_ART", "NM", null, null, null, 2_350_000, 2_600_000, 4)
                ));

        Product zapdos151 = createSingle("zapdos-ex-202-165-sv151", "Zapdos ex #202/165 (SIR)", set151,
                "Bộ ba chim huyền thoại Kanto xuất hiện cùng lúc trong artwork cực mãn nhãn.",
                "https://images.pokemontcg.io/sv3pt5/202_hires.png", false, 39,
                "202/165", "Special Illustration Rare", "Pokémon", "Basic, ex", "Lightning", 200, "Shiburingaru", "sv3pt5-202",
                List.of(
                        variant("SV151-202-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 1_250_000, 1_450_000, 9),
                        variant("SV151-202-EN-LP", "EN", "ALT_ART", "LP", null, null, null, 1_050_000, 1_250_000, 5)
                ));

        // GRADED SLABS (Stock = 1 for rare collector test!)
        Product umbreonPsa10 = createGraded("umbreon-vmax-215-203-psa-10", "Umbreon VMAX #215/203 (Moonbreon) — PSA 10", setEvolving,
                "Grail Card đỉnh cao của kỷ nguyên Sword & Shield, chấm điểm PSA 10 Gem Mint kèm mã Cert xác thực.",
                "https://images.pokemontcg.io/swsh7/215_hires.png", true, 6,
                "215/203", "Special Illustration Rare", "Darkness", 310, "KEIICHIRO ITO", "swsh7-215",
                variant("SLAB-MOONBREON-PSA10", "EN", "ALT_ART", "GRADED", "PSA", "10", "88421950", 29_500_000, 32_000_000, 1));

        Product charizardPsa10 = createGraded("charizard-ex-199-165-psa-10", "Charizard ex #199/165 (151) — PSA 10 Gem Mint", set151,
                "Bản đã qua kiểm định PSA 10 hoàn hảo không tì vết, bảo quản trong Slab chống UV.",
                "https://images.pokemontcg.io/sv3pt5/199_hires.png", true, 12,
                "199/165", "Special Illustration Rare", "Fire", 330, "miki kudo", "sv3pt5-199",
                variant("SLAB-ZARD151-PSA10", "EN", "ALT_ART", "GRADED", "PSA", "10", "91204418", 9_800_000, 10_500_000, 1));

        // SEALED & PRE-ORDER
        Product etb151 = createSealed("pokemon-151-elite-trainer-box", "Pokémon 151 Elite Trainer Box (ETB)", set151,
                "Hộp nguyên seal gồm 9 Booster Packs 151, 1 thẻ Promo Snorlax Full Art, 65 Sleeve và phụ kiện thi đấu.",
                "https://images.pokemontcg.io/sv3pt5/logo.png", true, false, null, 9, 64,
                List.of(
                        variant("SEAL-151-ETB-EN", "EN", "SEALED", "SEALED", null, null, null, 2_150_000, 2_450_000, 15)
                ));

        Product boosterBoxSurging = createSealed("surging-sparks-booster-box-36-packs", "Surging Sparks Booster (Gói lẻ / Box 36 Packs)", setSurging,
                "Nguyên seal chính hãng The Pokémon Company, tùy chọn gói lẻ (1 Pack) hoặc nguyên hộp Booster Box 36 gói săn Pikachu ex SIR.",
                "https://images.pokemontcg.io/sv8/logo.png", true, false, null, 36, 48,
                List.of(
                        variant("SEAL-SV8-BB-EN", "EN", "SEALED", "SEALED", null, null, null, 3_690_000, 3_950_000, 12),
                        variant("SEAL-SV8-PACK-EN", "EN", "SEALED", "SEALED", null, null, null, 115_000, 130_000, 80)
                ));

        createSealed("preorder-prismatic-evolutions-etb", "[PRE-ORDER] Prismatic Evolutions Elite Trainer Box", setPrismatic,
                "Đặt trước Set Eeveelutions hot nhất năm! Gồm 9 Booster Packs + Promo Eevee Full Art + 65 Sleeve.",
                "https://images.pokemontcg.io/sv8pt5/logo.png", true, true, LocalDate.now().plusDays(30), 9, 27,
                List.of(
                        variant("PRE-SV8PT5-ETB-EN", "EN", "SEALED", "SEALED", null, null, null, 1_850_000, 2_100_000, 25)
                ));

        // ACCESSORIES
        Product sleeveUltra = createAccessory("dragon-shield-matte-sleeves-100", "Bọc Bài Dragon Shield Matte Sleeves (100 cái)",
                "Bọc bài tiêu chuẩn giải đấu thế giới, mặt nhám chống trượt, bảo vệ mép thẻ tối ưu.",
                "/images/accessories/sleeves.svg", false, 150,
                List.of(
                        variant("ACC-DS-MATTE-BLK", "NA", "NA", "NEW", null, null, null, 280_000, 320_000, 45),
                        variant("ACC-DS-MATTE-CLR", "NA", "NA", "NEW", null, null, null, 280_000, 320_000, 30)
                ));

        Product toploaderPack = createAccessory("ultra-pro-toploader-35pt-25pcs", "Bộ 25 Toploader Ultra PRO 35pt + 100 Penny Sleeves",
                "Combo bảo vệ thẻ hiếm khỏi cong vênh, trầy xước và bụi bẩn chuẩn collector.",
                "/images/accessories/toploader.svg", false, 210,
                List.of(
                        variant("ACC-UP-TOPLOADER-25", "NA", "NA", "NEW", null, null, null, 135_000, 165_000, 60)
                ));

        Product binder9Pocket = createAccessory("vaultx-9-pocket-zip-binder", "Album Đựng Thẻ Vault X 9-Pocket Zip Binder (360 ngăn)",
                "Album khóa kéo chống bụi, ngăn nhét ngang (side-loading) không chứa acid/PVC làm ố thẻ.",
                "/images/accessories/binder.svg", true, 78,
                List.of(
                        variant("ACC-VAULTX-9P-BLK", "NA", "NA", "NEW", null, null, null, 690_000, 790_000, 18)
                ));

        // 4. Vouchers
        LocalDateTime now = LocalDateTime.now();
        createVoucher("POKE100K", "Giảm 100.000đ cho đơn từ 1.000.000đ", "Áp dụng toàn cửa hàng PokéVault",
                "FIXED_AMOUNT", "ALL", null, 100_000, null, 1_000_000, 200, 2, now.minusDays(1), now.plusDays(60));
        createVoucher("TRAINER10", "Giảm 10% tối đa 300.000đ", "Áp dụng toàn cửa hàng cho đơn từ 500k",
                "PERCENTAGE", "ALL", null, 10, 300_000L, 500_000, 150, 2, now.minusDays(1), now.plusDays(60));
        createVoucher("FREESHIP35", "Miễn phí vận chuyển tối đa 35.000đ", "Áp dụng đơn từ 300.000đ toàn quốc",
                "FREE_SHIPPING", "ALL", null, 35_000, null, 300_000, 500, 5, now.minusDays(1), now.plusDays(60));
        createVoucher("SV151FAN", "Giảm 150.000đ riêng cho Set 151", "Ưu đãi độc quyền dành cho fan Scarlet & Violet 151",
                "FIXED_AMOUNT", "SET", "SV3PT5", 150_000, null, 1_200_000, 80, 1, now.minusDays(1), now.plusDays(45));

        // 5. Active Flash Sale
        FlashSale fs = new FlashSale();
        fs.setName("Săn Deal Thẻ Hiếm Cuối Tuần");
        fs.setDescription("Giảm sốc số lượng có hạn cho thẻ SIR, Mew ex và phụ kiện bảo vệ thẻ!");
        fs.setStartTime(now.minusHours(2));
        fs.setEndTime(now.plusDays(7));
        fs.setActive(true);
        addFlashItem(fs, mew151.getVariants().get(0), 189_000, 10, 2);
        addFlashItem(fs, zapdos151.getVariants().get(0), 1_090_000, 5, 1);
        addFlashItem(fs, toploaderPack.getVariants().get(0), 99_000, 20, 2);
        addFlashItem(fs, etb151.getVariants().get(0), 1_990_000, 5, 1);
        flashSaleRepository.save(fs);

        // 6. Blog Categories & SEO Posts
        BlogCategory catAuth = createBlogCat("phan-biet-that-gia", "Phân biệt thật / giả", "Kinh nghiệm kiểm định thẻ Pokémon TCG chính hãng");
        BlogCategory catGuide = createBlogCat("huong-dan-bao-quan", "Hướng dẫn bảo quản & Grading", "Cách giữ thẻ luôn đạt chuẩn Near Mint và PSA 10");
        BlogCategory catNews = createBlogCat("tin-tuc-set-moi", "Tin tức Set mới", "Đánh giá các bộ mở rộng Scarlet & Violet mới nhất");

        createBlogPost("cach-phan-biet-the-pokemon-that-va-gia-chuan-2025",
                "5 Cách Phân Biệt Thẻ Pokémon TCG Thật và Giả Chính Xác 100%",
                "Hướng dẫn chi tiết kiểm tra lớp mực đen (black ink layer), texture vân nổi trên thẻ SIR, font chữ và ánh sáng mặt sau.",
                """
                Thị trường Pokémon TCG ngày càng phát triển kéo theo nhiều loại thẻ giả tinh vi. Dưới đây là 5 tiêu chí kiểm định mà đội ngũ PokéVault luôn áp dụng trước khi nhập kho:

                1. Kiểm tra Texture (vân nổi) trên thẻ Full Art / SIR: Thẻ thật có các đường vân dập nổi mịn như dấu vân tay uốn lượn theo đường viền nhân vật. Thẻ giả thường trơn láng hoặc ánh cầu vồng dọc đồng đều.
                2. Kiểm tra màu xanh mặt sau: Thẻ tiếng Anh chính hãng có sắc xanh lam sâu, độ tương phản rõ ràng giữa viền ngoài và nền xoáy Pokéball. Thẻ giả thường bị nhạt màu hoặc tím tái.
                3. Kiểm tra độ dày & lớp lõi mực đen: Nhìn nghiêng cạnh thẻ tiếng Anh thật sẽ thấy một đường chỉ mực đen siêu mảnh nằm giữa hai lớp giấy trắng.
                4. Soi font chữ & ký hiệu năng lượng: Chú ý khoảng cách ký tự ở phần mô tả chiêu thức, ký hiệu HP và biểu tượng bản quyền dưới chân thẻ.
                5. Mua tại địa chỉ có cam kết kiểm định & video đóng gói minh bạch như PokéVault, đặc biệt với các thẻ chấm điểm PSA/BGS/CGC có mã Cert tra cứu trực tuyến.
                """,
                "https://images.pokemontcg.io/sv3pt5/199_hires.png", catAuth, admin,
                "that-gia,kiem-dinh,collector,huong-dan", List.of(charizard151, umbreonPsa10, charizardPsa10));

        createBlogPost("huong-dan-bao-quan-the-pokemon-dat-chuan-psa-10",
                "Hướng Dẫn Bảo Quản Thẻ Pokémon Để Giữ Nguyên Độ Mới Near Mint & Săn PSA 10",
                "Quy trình Double Sleeve, chọn Toploader 35pt, sử dụng Zip Binder không PVC và kiểm soát độ ẩm bảo quản bộ sưu tập.",
                """
                Một vết trắng nhỏ ở góc mặt sau cũng có thể làm giá trị của thẻ Chase giảm 30–50%. Để bảo vệ thẻ tối ưu:

                - Luôn bọc ngay vào Penny Sleeve mềm (acid-free, PVC-free) ngay sau khi mở pack.
                - Cho vào Toploader 35pt cứng đối với thẻ giá trị cao hoặc xếp vào Album khóa kéo ngăn ngang (Side-loading Zip Binder) như Vault X.
                - Tránh ánh nắng trực tiếp gây phai màu (UV fading) và tránh môi trường ẩm cao khiến thẻ Foil bị cong (curling).
                - Tại PokéVault, mọi đơn hàng đều tuân thủ quy trình đóng gói 4 lớp (Sleeve → Toploader → Kẹp bìa cứng → Xốp hơi) giúp thẻ tới tay bạn an toàn tuyệt đối.
                """,
                "https://images.pokemontcg.io/swsh12pt5gg/GG69_hires.png", catGuide, admin,
                "bao-quan,psa-10,sleeve,toploader", List.of(sleeveUltra, toploaderPack, binder9Pocket));

        createBlogPost("danh-gia-set-scarlet-violet-151-va-prismatic-evolutions",
                "Đánh Giá Bộ 151 & Prismatic Evolutions: Vì Sao Collector Đổ Xô Sưu Tầm?",
                "Phân tích tỷ lệ kéo thẻ (pull rate), những lá bài đắt giá nhất và kinh nghiệm săn Pre-order an toàn.",
                """
                Scarlet & Violet 151 mang toàn bộ 151 Pokémon thế hệ Kanto huyền thoại trở lại với loạt Special Illustration Rare đỉnh cao như Charizard ex, Blastoise ex, Venusaur ex và Zapdos ex.

                Tiếp nối cơn sốt đó, Prismatic Evolutions tập trung vào gia đình Eevee & Eeveelutions với độ hiếm sưu tầm cực cao. Nếu bạn đang cân nhắc đầu tư hoặc mở pack giải trí, Elite Trainer Box (ETB) là lựa chọn cân bằng nhất giữa số lượng pack, thẻ promo độc quyền và hộp lưu trữ đẹp mắt.
                """,
                "https://images.pokemontcg.io/sv8/238_hires.png", catNews, admin,
                "sv151,prismatic-evolutions,pre-order,review", List.of(etb151, boosterBoxSurging, pikachuSurging));

        seedExpandedCatalogIfMissing();

        log.info("PokéVault initial dataset seeded successfully!");
    }

    private void seedExpandedCatalogIfMissing() {
        TcgSet set151 = setRepository.findByCodeIgnoreCase("SV3PT5").orElse(null);
        TcgSet setEvolving = setRepository.findByCodeIgnoreCase("SWSH7").orElse(null);
        TcgSet setCrown = setRepository.findByCodeIgnoreCase("SWSH12PT5").orElse(null);
        TcgSet setSurging = setRepository.findByCodeIgnoreCase("SV8").orElse(null);
        if (set151 == null || setEvolving == null || setCrown == null || setSurging == null) {
            return;
        }

        if (!productRepository.existsBySlug("blastoise-ex-200-165-sv151")) {
            createSingle("blastoise-ex-200-165-sv151", "Blastoise ex #200/165 (SIR)", set151,
                    "Thẻ Special Illustration Rare Blastoise ex dưới đáy đại dương thuộc bộ Scarlet & Violet 151.",
                    "https://images.pokemontcg.io/sv3pt5/200_hires.png", true, 36,
                    "200/165", "Special Illustration Rare", "Pokémon", "Stage 2, ex", "Water", 330, "Mitsuhiro Arita", "sv3pt5-200",
                    List.of(
                            variant("SV151-200-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 1_850_000, 2_050_000, 6),
                            variant("SV151-200-EN-LP", "EN", "ALT_ART", "LP", null, null, null, 1_590_000, 1_750_000, 4)
                    ));
        }

        if (!productRepository.existsBySlug("venusaur-ex-198-165-sv151")) {
            createSingle("venusaur-ex-198-165-sv151", "Venusaur ex #198/165 (SIR)", set151,
                    "Artwork khu rừng nhiệt đới đầy sắc màu của Venusaur ex trong Scarlet & Violet 151.",
                    "https://images.pokemontcg.io/sv3pt5/198_hires.png", false, 29,
                    "198/165", "Special Illustration Rare", "Pokémon", "Stage 2, ex", "Grass", 340, "Yoriyuki Ikegami", "sv3pt5-198",
                    List.of(
                            variant("SV151-198-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 1_650_000, 1_850_000, 7),
                            variant("SV151-198-JP-NM", "JP", "ALT_ART", "NM", null, null, null, 1_320_000, 1_500_000, 5)
                    ));
        }

        if (!productRepository.existsBySlug("alakazam-ex-201-165-sv151")) {
            createSingle("alakazam-ex-201-165-sv151", "Alakazam ex #201/165 (SIR)", set151,
                    "Lá bài Special Illustration Rare Alakazam ex ấn tượng của bộ 151.",
                    "https://images.pokemontcg.io/sv3pt5/201_hires.png", false, 22,
                    "201/165", "Special Illustration Rare", "Pokémon", "Stage 2, ex", "Psychic", 310, "kantaro", "sv3pt5-201",
                    List.of(
                            variant("SV151-201-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 1_190_000, 1_350_000, 8)
                    ));
        }

        if (!productRepository.existsBySlug("pikachu-173-165-sv151")) {
            createSingle("pikachu-173-165-sv151", "Pikachu #173/165 (Illustration Rare)", set151,
                    "Thẻ Illustration Rare Pikachu dạo phố cực được săn đón trong bộ 151.",
                    "https://images.pokemontcg.io/sv3pt5/173_hires.png", true, 54,
                    "173/165", "Illustration Rare", "Pokémon", "Basic", "Lightning", 60, "Hiroyuki Yamamoto", "sv3pt5-173",
                    List.of(
                            variant("SV151-173-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 720_000, 820_000, 11),
                            variant("SV151-173-JP-NM", "JP", "FULL_ART", "NM", null, null, null, 450_000, 520_000, 9)
                    ));
        }

        if (!productRepository.existsBySlug("charmander-168-165-sv151")) {
            createSingle("charmander-168-165-sv151", "Charmander #168/165 (Illustration Rare)", set151,
                    "Lá bài khởi đầu trong chuỗi tiến hóa liên hoàn Charmander - Charmeleon - Charizard ex 151.",
                    "https://images.pokemontcg.io/sv3pt5/168_hires.png", false, 41,
                    "168/165", "Illustration Rare", "Pokémon", "Basic", "Fire", 70, "miki kudo", "sv3pt5-168",
                    List.of(
                            variant("SV151-168-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 1_050_000, 1_190_000, 6)
                    ));
        }

        if (!productRepository.existsBySlug("rayquaza-vmax-218-203-evolving-skies")) {
            createSingle("rayquaza-vmax-218-203-evolving-skies", "Rayquaza VMAX #218/203 (Alt Art)", setEvolving,
                    "Thẻ Chase hạng nặng song hành cùng Moonbreon trong bộ Evolving Skies.",
                    "https://images.pokemontcg.io/swsh7/218_hires.png", true, 15,
                    "218/203", "Special Illustration Rare", "Pokémon", "VMAX", "Dragon", 320, "Anesaki Dynamic", "swsh7-218",
                    List.of(
                            variant("SWSH7-218-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 11_900_000, 12_800_000, 2)
                    ));
        }

        if (!productRepository.existsBySlug("dragonite-v-192-203-evolving-skies")) {
            createSingle("dragonite-v-192-203-evolving-skies", "Dragonite V #192/203 (Alt Art)", setEvolving,
                    "Artwork Dragonite ngủ trên mây nổi tiếng nhất kỷ nguyên Sword & Shield.",
                    "https://images.pokemontcg.io/swsh7/192_hires.png", false, 23,
                    "192/203", "Special Illustration Rare", "Pokémon", "V", "Dragon", 230, "Atsushi Furusawa", "swsh7-192",
                    List.of(
                            variant("SWSH7-192-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 4_650_000, 4_950_000, 3)
                    ));
        }

        if (!productRepository.existsBySlug("arceus-vstar-gg70-crown-zenith")) {
            createSingle("arceus-vstar-gg70-crown-zenith", "Arceus VSTAR #GG70/GG70 (Gold)", setCrown,
                    "Thẻ Gold Secret Rare Arceus VSTAR thuộc bộ tứ kết nối tranh của Crown Zenith.",
                    "https://images.pokemontcg.io/swsh12pt5gg/GG70_hires.png", false, 28,
                    "GG70/GG70", "Hyper Rare", "Pokémon", "VSTAR", "Colorless", 280, "AKIRA EGAWA", "swsh12pt5gg-GG70",
                    List.of(
                            variant("CZ-GG70-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 2_290_000, 2_490_000, 5)
                    ));
        }

        if (!productRepository.existsBySlug("origin-forme-palkia-vstar-gg67-crown-zenith")) {
            createSingle("origin-forme-palkia-vstar-gg67-crown-zenith", "Origin Forme Palkia VSTAR #GG67/GG70 (Gold)", setCrown,
                    "Thẻ Gold Secret Rare Palkia VSTAR phong cách khắc họa cổ điển của AKIRA EGAWA.",
                    "https://images.pokemontcg.io/swsh12pt5gg/GG67_hires.png", false, 19,
                    "GG67/GG70", "Hyper Rare", "Pokémon", "VSTAR", "Water", 280, "AKIRA EGAWA", "swsh12pt5gg-GG67",
                    List.of(
                            variant("CZ-GG67-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 1_450_000, 1_600_000, 6)
                    ));
        }

        if (!productRepository.existsBySlug("origin-forme-dialga-vstar-gg68-crown-zenith")) {
            createSingle("origin-forme-dialga-vstar-gg68-crown-zenith", "Origin Forme Dialga VSTAR #GG68/GG70 (Gold)", setCrown,
                    "Thẻ Gold Secret Rare Dialga VSTAR hoàn thiện bộ tứ Galarian Gallery.",
                    "https://images.pokemontcg.io/swsh12pt5gg/GG68_hires.png", false, 17,
                    "GG68/GG70", "Hyper Rare", "Pokémon", "VSTAR", "Metal", 280, "AKIRA EGAWA", "swsh12pt5gg-GG68",
                    List.of(
                            variant("CZ-GG68-EN-NM", "EN", "FULL_ART", "NM", null, null, null, 1_550_000, 1_720_000, 5)
                    ));
        }

        if (!productRepository.existsBySlug("latias-ex-239-191-surging-sparks")) {
            createSingle("latias-ex-239-191-surging-sparks", "Latias ex #239/191 (SIR)", setSurging,
                    "Thẻ SIR hàng đầu trong Surging Sparks, nối khung tranh cùng Latios Illustration Rare.",
                    "https://images.pokemontcg.io/sv8/239_hires.png", true, 26,
                    "239/191", "Special Illustration Rare", "Pokémon", "Basic, ex", "Psychic", 210, "OKACHEKE", "sv8-239",
                    List.of(
                            variant("SV8-239-EN-NM", "EN", "ALT_ART", "NM", null, null, null, 5_100_000, 5_450_000, 3)
                    ));
        }

        if (!productRepository.existsBySlug("rayquaza-vmax-218-203-psa-10")) {
            createGraded("rayquaza-vmax-218-203-psa-10", "Rayquaza VMAX #218/203 — PSA 10 Gem Mint", setEvolving,
                    "Phiên bản đã kiểm định PSA 10 hoàn hảo của Rayquaza VMAX Alt Art, có mã Cert tra cứu.",
                    "https://images.pokemontcg.io/swsh7/218_hires.png", false, 4,
                    "218/203", "Special Illustration Rare", "Dragon", 320, "Anesaki Dynamic", "swsh7-218",
                    variant("SLAB-RAYQUAZA-PSA10", "EN", "ALT_ART", "GRADED", "PSA", "10", "89310472", 18_500_000, 19_900_000, 1));
        }

        if (!productRepository.existsBySlug("crown-zenith-elite-trainer-box")) {
            createSealed("crown-zenith-elite-trainer-box", "Crown Zenith Elite Trainer Box (ETB)", setCrown,
                    "Hộp ETB nguyên seal gồm 10 Booster Packs Crown Zenith cùng thẻ Promo Lucario VSTAR Full Art.",
                    "https://images.pokemontcg.io/swsh12pt5/logo.png", false, false, null, 10, 38,
                    List.of(
                            variant("SEAL-CZ-ETB-EN", "EN", "SEALED", "SEALED", null, null, null, 1_950_000, 2_190_000, 10)
                    ));
        }

        if (!productRepository.existsBySlug("evolving-skies-booster-pack-single")) {
            createSealed("evolving-skies-booster-pack-single", "Evolving Skies Booster Pack (Gói lẻ)", setEvolving,
                    "Gói bài nguyên seal chính hãng thuộc set Evolving Skies, cơ hội mở ra Umbreon VMAX và Rayquaza VMAX.",
                    "https://images.pokemontcg.io/swsh7/logo.png", false, false, null, 1, 95,
                    List.of(
                            variant("SEAL-SWSH7-PACK-EN", "EN", "SEALED", "SEALED", null, null, null, 420_000, 460_000, 24)
                    ));
        }

        syncLegacySeededData();
    }

    private void syncLegacySeededData() {
        Long reviewTotal = em.createQuery("SELECT COUNT(r) FROM ProductReview r", Long.class).getSingleResult();
        if (reviewTotal == 0L) {
            em.createQuery("UPDATE Product p SET p.reviewCount = 0, p.ratingAvg = 0 WHERE p.reviewCount > 0")
                    .executeUpdate();
        }

        java.util.Map<String, String> accessorySvgs = java.util.Map.of(
                "dragon-shield-matte-sleeves-100", "/images/accessories/sleeves.svg",
                "ultra-pro-toploader-35pt-25pcs", "/images/accessories/toploader.svg",
                "vaultx-9-pocket-zip-binder", "/images/accessories/binder.svg"
        );
        accessorySvgs.forEach((slug, svgPath) -> productRepository.findBySlug(slug).ifPresent(p -> {
            if (p.getBaseImageUrl() != null && p.getBaseImageUrl().endsWith("symbol.png")) {
                p.setBaseImageUrl(svgPath);
                productRepository.save(p);
            }
        }));

        // Keep demo Flash Sale active if all flash sales expired so storefront demo always works
        LocalDateTime now = LocalDateTime.now();
        List<FlashSale> allSales = flashSaleRepository.findAllByOrderByStartTimeDesc();
        boolean hasAnyActiveOrUpcoming = allSales.stream()
                .anyMatch(s -> Boolean.TRUE.equals(s.getActive()) && s.getEndTime() != null && !s.getEndTime().isBefore(now));
        if (!hasAnyActiveOrUpcoming) {
            allSales.stream()
                    .filter(s -> Boolean.TRUE.equals(s.getActive()) && "Săn Deal Thẻ Hiếm Cuối Tuần".equals(s.getName()))
                    .findFirst()
                    .ifPresent(demoSale -> {
                        demoSale.setStartTime(now.minusHours(2));
                        demoSale.setEndTime(now.plusDays(7));
                        flashSaleRepository.save(demoSale);
                    });
        }
    }

    private User createUser(String email, String rawPass, String name, String phone, RoleName role) {
        User u = new User();
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPass));
        u.setFullName(name);
        u.setPhone(phone);
        u.setRole(role);
        u.setActive(true);
        u.setEmailVerified(true);
        u.setPointBalance(0L);
        return userRepository.save(u);
    }

    private TcgSet createSet(String code, String name, String series, LocalDate releaseDate, int total, String logo, String symbol) {
        TcgSet s = new TcgSet();
        s.setCode(code);
        s.setName(name);
        s.setSeries(series);
        s.setReleaseDate(releaseDate);
        s.setTotalCards(total);
        s.setLogoUrl(logo);
        s.setSymbolUrl(symbol);
        return setRepository.save(s);
    }

    private ProductVariant variant(String sku, String lang, String finish, String cond,
                                   String gradeCo, String gradeScore, String cert,
                                   long price, long origPrice, int stock) {
        ProductVariant v = new ProductVariant();
        v.setSku(sku);
        v.setLanguage(lang);
        v.setFinish(finish);
        v.setCardCondition(cond);
        v.setGradingCompany(gradeCo);
        v.setGradeScore(gradeScore);
        v.setCertNumber(cert);
        v.setPrice(BigDecimal.valueOf(price));
        v.setOriginalPrice(BigDecimal.valueOf(origPrice));
        v.setAvailableStock(stock);
        v.setLowStockThreshold(3);
        v.setActive(true);
        return v;
    }

    private Product createSingle(String slug, String name, TcgSet set, String desc, String img, boolean featured, int sold,
                                 String cardNo, String rarity, String supertype, String subtypes, String pokeType, int hp,
                                 String artist, String extId, List<ProductVariant> variants) {
        Product p = new Product();
        p.setSlug(slug);
        p.setName(name);
        p.setProductType(ProductType.SINGLE);
        p.setTcgSet(set);
        p.setShortDescription(desc);
        p.setDescription(desc + " Cam kết chính hãng 100%, đóng gói chống cong 4 lớp chuẩn collector.");
        p.setBaseImageUrl(img);
        p.setFeatured(featured);
        p.setSoldCount(sold);
        p.setRatingAvg(BigDecimal.ZERO);
        p.setReviewCount(0);

        CardMetadata m = new CardMetadata();
        m.setProduct(p);
        m.setCardNumber(cardNo);
        m.setRarity(rarity);
        m.setSupertype(supertype);
        m.setSubtypes(subtypes);
        m.setPokemonType(pokeType);
        m.setHp(hp);
        m.setArtist(artist);
        m.setExternalApiId(extId);
        p.setCardMetadata(m);

        for (ProductVariant v : variants) {
            v.setProduct(p);
            p.getVariants().add(v);
        }
        ProductImage pi = new ProductImage();
        pi.setProduct(p);
        pi.setUrl(img);
        pi.setImageType("STOCK_ART");
        p.getImages().add(pi);
        return productRepository.save(p);
    }

    private Product createGraded(String slug, String name, TcgSet set, String desc, String img, boolean featured, int sold,
                                 String cardNo, String rarity, String pokeType, int hp, String artist, String extId, ProductVariant slab) {
        Product p = new Product();
        p.setSlug(slug);
        p.setName(name);
        p.setProductType(ProductType.GRADED);
        p.setTcgSet(set);
        p.setShortDescription(desc);
        p.setDescription(desc + " Sản phẩm độc bản (tồn kho 1), hỗ trợ tra cứu Cert Number trực tiếp tại hãng chấm điểm.");
        p.setBaseImageUrl(img);
        p.setFeatured(featured);
        p.setSoldCount(sold);
        p.setRatingAvg(BigDecimal.ZERO);
        p.setReviewCount(0);

        CardMetadata m = new CardMetadata();
        m.setProduct(p);
        m.setCardNumber(cardNo);
        m.setRarity(rarity);
        m.setSupertype("Pokémon");
        m.setPokemonType(pokeType);
        m.setHp(hp);
        m.setArtist(artist);
        m.setExternalApiId(extId);
        p.setCardMetadata(m);

        slab.setProduct(p);
        p.getVariants().add(slab);

        ProductImage pi = new ProductImage();
        pi.setProduct(p);
        pi.setUrl(img);
        pi.setImageType("REAL_FRONT");
        p.getImages().add(pi);
        return productRepository.save(p);
    }

    private Product createSealed(String slug, String name, TcgSet set, String desc, String img, boolean featured,
                                 boolean preorder, LocalDate expectedRelease, int packCount, int sold, List<ProductVariant> variants) {
        Product p = new Product();
        p.setSlug(slug);
        p.setName(name);
        p.setProductType(ProductType.SEALED);
        p.setTcgSet(set);
        p.setShortDescription(desc);
        p.setDescription(desc + " Hàng nguyên seal nhà máy (Factory Sealed), có tem niêm phong bảo vệ hộp.");
        p.setBaseImageUrl(img);
        p.setFeatured(featured);
        p.setPreorder(preorder);
        p.setExpectedReleaseDate(expectedRelease);
        p.setPackCount(packCount);
        p.setSoldCount(sold);
        p.setRatingAvg(BigDecimal.ZERO);
        p.setReviewCount(0);
        for (ProductVariant v : variants) {
            v.setProduct(p);
            p.getVariants().add(v);
        }
        return productRepository.save(p);
    }

    private Product createAccessory(String slug, String name, String desc, String img, boolean featured, int sold, List<ProductVariant> variants) {
        Product p = new Product();
        p.setSlug(slug);
        p.setName(name);
        p.setProductType(ProductType.ACCESSORY);
        p.setShortDescription(desc);
        p.setDescription(desc);
        p.setBaseImageUrl(img);
        p.setFeatured(featured);
        p.setSoldCount(sold);
        p.setRatingAvg(BigDecimal.ZERO);
        p.setReviewCount(0);
        for (ProductVariant v : variants) {
            v.setProduct(p);
            p.getVariants().add(v);
        }
        return productRepository.save(p);
    }

    private void createVoucher(String code, String title, String desc, String type, String scopeType, String scopeVal,
                               long discount, Long maxDiscount, long minOrder, int usageLimit, int perUserLimit,
                               LocalDateTime start, LocalDateTime end) {
        Voucher v = new Voucher();
        v.setCode(code);
        v.setTitle(title);
        v.setDescription(desc);
        v.setVoucherType(type);
        v.setScopeType(scopeType);
        v.setScopeValue(scopeVal);
        v.setDiscountValue(BigDecimal.valueOf(discount));
        v.setMaxDiscountAmount(maxDiscount != null ? BigDecimal.valueOf(maxDiscount) : null);
        v.setMinOrderAmount(BigDecimal.valueOf(minOrder));
        v.setUsageLimit(usageLimit);
        v.setPerUserLimit(perUserLimit);
        v.setStartDate(start);
        v.setEndDate(end);
        v.setActive(true);
        voucherRepository.save(v);
    }

    private void addFlashItem(FlashSale fs, ProductVariant variant, long salePrice, int quota, int maxPerUser) {
        FlashSaleItem item = new FlashSaleItem();
        item.setFlashSale(fs);
        item.setVariant(variant);
        item.setSalePrice(BigDecimal.valueOf(salePrice));
        item.setTotalQuota(quota);
        item.setMaxPerUser(maxPerUser);
        fs.getItems().add(item);
    }

    private BlogCategory createBlogCat(String slug, String name, String desc) {
        BlogCategory c = new BlogCategory();
        c.setSlug(slug);
        c.setName(name);
        c.setDescription(desc);
        em.persist(c);
        return c;
    }

    private void createBlogPost(String slug, String title, String excerpt, String content, String img,
                                BlogCategory cat, User author, String tags, List<Product> related) {
        BlogPost post = new BlogPost();
        post.setSlug(slug);
        post.setTitle(title);
        post.setExcerpt(excerpt);
        post.setContent(content);
        post.setFeaturedImageUrl(img);
        post.setMetaTitle(title + " | PokéVault TCG");
        post.setMetaDescription(excerpt);
        post.setCategory(cat);
        post.setAuthor(author);
        post.setTagsCsv(tags);
        post.setStatus("PUBLISHED");
        post.setPublishedAt(LocalDateTime.now().minusDays(1));
        post.setViewCount(128L);
        post.setRelatedProducts(related);
        em.persist(post);
    }
}
