import Link from "next/link";
import { ShieldCheck, PackageCheck, RefreshCw, Headphones } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[#1C1917] text-stone-300 mt-16">
      <div className="border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-stone-100 text-sm">Hàng thật 100% (Anh / Nhật)</h4>
              <p className="text-xs text-stone-400 mt-1">Kiểm tra kỹ từng lá trước khi gửi. Thẻ PSA/CGC đều có mã Cert để tự check.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <PackageCheck className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-stone-100 text-sm">Đóng gói kỹ, không cong góc</h4>
              <p className="text-xs text-stone-400 mt-1">Bọc sleeve, kẹp toploader, ép hai mặt bìa cứng và bọc chống sốc cẩn thận.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-stone-100 text-sm">Hỗ trợ đổi trả trong 7 ngày</h4>
              <p className="text-xs text-stone-400 mt-1">Hoàn tiền hoặc đổi mới nhanh nếu giao nhầm mẫu hay hư hại lúc vận chuyển.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Headphones className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-stone-100 text-sm">Nhắn tin hỏi shop bất cứ lúc nào</h4>
              <p className="text-xs text-stone-400 mt-1">Tư vấn chọn hộp theo tầm giá, xem tình trạng thẻ NM/LP hay hỗ trợ đơn hàng.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-9 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="font-black text-xl text-white">
            Poké<span className="text-[#E04848]">Vault</span>
          </div>
          <p className="text-stone-400 text-xs mt-2.5 leading-relaxed max-w-xs">
            Cửa hàng thẻ bài Pokémon chính hãng dành cho người chơi và anh em sưu tầm tại Việt Nam.
          </p>
        </div>
        <div>
          <h5 className="font-bold text-stone-100 mb-3 text-xs uppercase tracking-wider">Danh mục</h5>
          <ul className="space-y-2 text-xs text-stone-400">
            <li><Link href="/products?productType=SINGLE" className="hover:text-white">Thẻ lẻ Anh / Nhật</Link></li>
            <li><Link href="/products?productType=SEALED" className="hover:text-white">Booster Box & Elite Trainer Box</Link></li>
            <li><Link href="/products?productType=GRADED" className="hover:text-white">Thẻ PSA / CGC / BGS</Link></li>
            <li><Link href="/flash-sale" className="hover:text-white">Deal giờ vàng</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-bold text-stone-100 mb-3 text-xs uppercase tracking-wider">Hỗ trợ khách hàng</h5>
          <ul className="space-y-2 text-xs text-stone-400">
            <li><Link href="/vouchers" className="hover:text-white">Kho mã giảm giá</Link></li>
            <li><Link href="/account/points" className="hover:text-white">Điểm danh tích Xu</Link></li>
            <li><Link href="/blog" className="hover:text-white">Kinh nghiệm check thẻ thật / giả</Link></li>
            <li><Link href="/compare" className="hover:text-white">So sánh thẻ đã chọn</Link></li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-stone-500 py-4 border-t border-stone-800">
        © 2026 PokéVault — Shop Thẻ Bài Pokémon Chính Hãng.
      </div>
    </footer>
  );
}
