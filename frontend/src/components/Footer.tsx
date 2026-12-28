import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-black text-white mt-20">
      <div className="max-w-[1280px] mx-auto px-4 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-[13px]">
        <div className="space-y-2.5">
          <h4 className="font-bold uppercase tracking-wider text-xs text-white">Thông tin</h4>
          <p className="text-neutral-400 leading-relaxed">
            POKÉVAULT STORE<br />
            01 Võ Văn Ngân, TP. Thủ Đức, TP. Hồ Chí Minh
          </p>
          <p className="text-neutral-400">Điện thoại: 0901 234 567</p>
          <p className="text-neutral-400">Email: contact@pokevault.vn</p>
        </div>

        <div className="space-y-2.5">
          <h4 className="font-bold uppercase tracking-wider text-xs text-white">Chính sách</h4>
          <ul className="space-y-2 text-neutral-400">
            <li><Link href="/policies#returns" className="hover:text-white transition">Chính sách đổi trả &amp; bảo hành</Link></li>
            <li><Link href="/policies#shipping" className="hover:text-white transition">Chính sách giao hàng</Link></li>
            <li><Link href="/policies#payment" className="hover:text-white transition">Chính sách thanh toán</Link></li>
            <li><Link href="/policies#privacy" className="hover:text-white transition">Chính sách bảo mật</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="font-bold uppercase tracking-wider text-xs text-white">Hỗ trợ</h4>
          <ul className="space-y-2 text-neutral-400">
            <li><Link href="/products" className="hover:text-white transition">Tìm kiếm sản phẩm</Link></li>
            <li><Link href="/vouchers" className="hover:text-white transition">Mã giảm giá</Link></li>
            <li><Link href="/account/points" className="hover:text-white transition">Tích điểm thành viên</Link></li>
            <li><Link href="/compare" className="hover:text-white transition">So sánh sản phẩm</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <h4 className="font-bold uppercase tracking-wider text-xs text-white">Danh mục nổi bật</h4>
          <ul className="space-y-2 text-neutral-400">
            <li><Link href="/products?productType=SINGLE" className="hover:text-white transition">Pokemon Singles</Link></li>
            <li><Link href="/products?productType=SEALED" className="hover:text-white transition">Booster Box &amp; ETB</Link></li>
            <li><Link href="/products?productType=GRADED" className="hover:text-white transition">Thẻ Graded PSA / CGC</Link></li>
            <li><Link href="/products?productType=ACCESSORY" className="hover:text-white transition">Phụ kiện TCG</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-neutral-800 py-4 text-center text-xs text-neutral-500">
        © Bản quyền thuộc về PokéVault Store.
      </div>
    </footer>
  );
}
