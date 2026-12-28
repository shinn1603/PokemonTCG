import Link from "next/link";

export const metadata = {
  title: "Chính sách cửa hàng | PokéVault Store"
};

export default function PoliciesPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Chính sách cửa hàng</span>
      </div>

      <div className="border-b border-neutral-200 pb-5 space-y-2">
        <h1 className="text-2xl font-semibold text-black">Chính sách &amp; Cam kết PokéVault</h1>
        <p className="text-xs text-neutral-500">
          Áp dụng cho toàn bộ đơn hàng thẻ lẻ (Singles), hộp nguyên seal (Sealed), thẻ chấm điểm (PSA/BGS/CGC) và phụ kiện TCG.
        </p>
        <div className="flex flex-wrap gap-2 pt-2 text-xs">
          <a href="#returns" className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black">Đổi trả &amp; Bảo hành</a>
          <a href="#shipping" className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black">Giao hàng &amp; Đóng gói</a>
          <a href="#payment" className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black">Thanh toán &amp; Giữ hàng</a>
          <a href="#privacy" className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black">Bảo mật thông tin</a>
        </div>
      </div>

      <section id="returns" className="scroll-mt-32 space-y-3 border-b border-neutral-200 pb-8 text-sm text-neutral-700 leading-relaxed">
        <h2 className="text-base font-semibold uppercase tracking-wide text-black">1. Chính sách đổi trả &amp; bảo hành chính hãng</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Cam kết 100% sản phẩm Pokémon TCG chính hãng (bản Tiếng Anh / Tiếng Nhật). Thẻ Graded PSA / BGS / CGC có mã Cert tra cứu trực tuyến.</li>
          <li>Hỗ trợ đổi trả và hoàn tiền trong vòng <strong>7 ngày</strong> kể từ thời điểm đơn hàng giao thành công nếu sản phẩm bị hư hại khi vận chuyển, giao sai phiên bản/ngôn ngữ hoặc tình trạng không đúng mô tả.</li>
          <li>Để đảm bảo quyền lợi minh bạch, khách hàng vui lòng cung cấp <strong>video mở hộp (unbox) liền mạch</strong> ngay khi nhận kiện hàng.</li>
          <li>Tiền hoàn được xử lý linh hoạt qua ví điểm thưởng PokéPoint (1 điểm = 1₫, nhận ngay) hoặc chuyển khoản ngân hàng trong 1–3 ngày làm việc.</li>
        </ul>
      </section>

      <section id="shipping" className="scroll-mt-32 space-y-3 border-b border-neutral-200 pb-8 text-sm text-neutral-700 leading-relaxed">
        <h2 className="text-base font-semibold uppercase tracking-wide text-black">2. Chính sách giao hàng &amp; quy cách đóng gói TCG</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Thẻ lẻ (Singles):</strong> Bọc sleeve mềm, đặt trong toploader 35pt cứng, kẹp bìa carton hai mặt và bọc chống sốc trước khi đóng hộp.</li>
          <li><strong>Thẻ Graded (PSA/BGS/CGC):</strong> Bọc túi chống trầy slab, đệm xốp nhiều lớp và dán tem niêm phong bảo vệ.</li>
          <li><strong>Hàng Sealed (Booster Box / ETB):</strong> Giữ nguyên màng co nhà máy, chèn bảo vệ góc và đóng thùng carton cứng.</li>
          <li><strong>Vận chuyển tiêu chuẩn (GHN):</strong> 2–4 ngày toàn quốc. <strong>Giao hỏa tốc nội thành:</strong> 2–4 giờ tại TP. Hồ Chí Minh và Hà Nội.</li>
          <li>Đối với giỏ hàng có cả hàng có sẵn và hàng đặt trước (Pre-order), bạn có thể dùng nút <em>&ldquo;Chỉ chọn hàng có sẵn&rdquo;</em> trong giỏ hàng để tách đơn và nhận hàng có sẵn sớm hơn.</li>
        </ul>
      </section>

      <section id="payment" className="scroll-mt-32 space-y-3 border-b border-neutral-200 pb-8 text-sm text-neutral-700 leading-relaxed">
        <h2 className="text-base font-semibold uppercase tracking-wide text-black">3. Chính sách thanh toán &amp; giữ tồn kho</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Thanh toán khi nhận hàng (COD):</strong> Áp dụng cho đơn hàng có sẵn với tổng giá trị từ <strong>3.000.000₫ trở xuống</strong>.</li>
          <li><strong>Chuyển khoản VietQR / Ví MoMo:</strong> Bắt buộc cho đơn hàng trên 3.000.000₫ hoặc đơn có sản phẩm Pre-order. Hệ thống tự động <strong>giữ tồn kho 15 phút</strong> để hoàn tất thanh toán.</li>
          <li>Khi hủy đơn hàng hợp lệ, hệ thống tự động hoàn lại mã giảm giá, điểm thưởng đã dùng và tiền thanh toán (nếu đã chuyển khoản) vào ví điểm của bạn.</li>
        </ul>
      </section>

      <section id="privacy" className="scroll-mt-32 space-y-3 text-sm text-neutral-700 leading-relaxed">
        <h2 className="text-base font-semibold uppercase tracking-wide text-black">4. Chính sách bảo mật thông tin</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Thông tin cá nhân, số điện thoại và địa chỉ giao hàng chỉ được sử dụng cho mục đích xác nhận đơn hàng, vận chuyển và chăm sóc sau bán hàng.</li>
          <li>Mật khẩu tài khoản được mã hóa một chiều (BCrypt) và phiên đăng nhập sử dụng cơ chế JWT có làm mới tự động.</li>
          <li>Liên hệ hỗ trợ nhanh qua Hotline <strong>0901 234 567</strong>, Email <strong>contact@pokevault.vn</strong> hoặc khung Chat trực tuyến ở góc phải màn hình.</li>
        </ul>
      </section>
    </div>
  );
}
