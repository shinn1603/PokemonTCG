import Link from "next/link";
import { ShieldCheck, PackageCheck, RefreshCw, Headphones } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300 mt-16">
      <div className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-7 h-7 text-amber-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">100% Chính Hãng EN/JP</h4>
              <p className="text-xs text-slate-400 mt-1">Kiểm định lớp mực đen, vân nổi SIR & tra cứu mã Cert PSA/BGS/CGC.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <PackageCheck className="w-7 h-7 text-blue-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Đóng Gói 4 Lớp Chuẩn TCG</h4>
              <p className="text-xs text-slate-400 mt-1">Sleeve → Toploader 35pt → Kẹp bìa cứng → Xốp hơi chống nước/cong.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <RefreshCw className="w-7 h-7 text-emerald-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Đổi Trả Minh Bạch 7 Ngày</h4>
              <p className="text-xs text-slate-400 mt-1">Số hóa quy trình đổi trả kèm video unbox, hoàn tiền PokéPoint tức thì hoặc ngân hàng.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Headphones className="w-7 h-7 text-purple-400 shrink-0" />
            <div>
              <h4 className="font-bold text-white text-sm">Trợ Lý AI & CSKH 24/7</h4>
              <p className="text-xs text-slate-400 mt-1">Hỗ trợ chọn thẻ theo ngân sách, tư vấn Condition NM/LP và giao hỏa tốc nội thành.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
        <div>
          <div className="font-extrabold text-xl text-white">
            Poké<span className="text-blue-400">Vault</span> TCG
          </div>
          <p className="text-slate-400 text-xs mt-2 leading-relaxed">
            Nền tảng thương mại điện tử chuyên biệt về thẻ bài Pokémon TCG tại Việt Nam — xây dựng theo kiến trúc mở sẵn sàng cho Buylist, Price Tracker và Marketplace kiểm định.
          </p>
        </div>
        <div>
          <h5 className="font-bold text-white mb-3">Danh mục chính</h5>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/products?productType=SINGLE" className="hover:text-white">Thẻ lẻ Singles (EN/JP)</Link></li>
            <li><Link href="/products?productType=SEALED" className="hover:text-white">Booster Box & Elite Trainer Box</Link></li>
            <li><Link href="/products?productType=GRADED" className="hover:text-white">Thẻ chấm điểm PSA / CGC / BGS</Link></li>
            <li><Link href="/flash-sale" className="hover:text-white">Flash Sale khung giờ vàng</Link></li>
          </ul>
        </div>
        <div>
          <h5 className="font-bold text-white mb-3">Tiện ích Collector</h5>
          <ul className="space-y-2 text-xs text-slate-400">
            <li><Link href="/vouchers" className="hover:text-white">Kho Voucher & Giảm giá đa tầng</Link></li>
            <li><Link href="/account/points" className="hover:text-white">Điểm danh nhận PokéPoint hằng ngày</Link></li>
            <li><Link href="/blog" className="hover:text-white">Cẩm nang phân biệt thật/giả & bảo quản</Link></li>
            <li><Link href="/compare" className="hover:text-white">So sánh thẻ & giá biến thể</Link></li>
          </ul>
        </div>
      </div>
      <div className="text-center text-xs text-slate-500 py-4 border-t border-slate-800">
        © 2025–2026 PokéVault TCG Store — Đồ án Thương mại điện tử (Spring Boot + Next.js + PostgreSQL).
      </div>
    </footer>
  );
}
