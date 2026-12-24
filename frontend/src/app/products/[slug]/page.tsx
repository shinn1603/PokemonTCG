"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingCart,
  Heart,
  Scale,
  ShieldCheck,
  ExternalLink,
  Share2,
  Star,
  Award,
  PackageCheck,
  Check
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductDetail, ProductVariant } from "@/lib/types";
import { formatDateTime, formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";

interface ReviewItem {
  id: number;
  userName: string;
  rating: number;
  content: string;
  imageUrls: string[];
  videoUrl?: string;
  createdAt: string;
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user, addToCart, toggleCompare, toast } = useApp();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [qty, setQty] = useState(1);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [wishlisted, setWishlisted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiFetch<ProductDetail>(`/api/v1/catalog/products/${slug}`)
      .then((res) => {
        setProduct(res.data);
        const firstAvail = res.data.variants.find((v) => v.availableStock > 0) || res.data.variants[0] || null;
        setSelectedVariant(firstAvail);
        return apiFetch<ReviewItem[]>(`/api/v1/reviews/product/${res.data.id}`);
      })
      .then((revRes) => setReviews(revRes.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  const handleToggleWishlist = async () => {
    if (!user) {
      toast("Vui lòng đăng nhập để lưu sản phẩm yêu thích", "error");
      return;
    }
    if (!product) return;
    try {
      const res = await apiFetch<{ wishlisted: boolean }>(`/api/v1/catalog/wishlist/${product.id}`, { method: "POST" });
      setWishlisted(res.data.wishlisted);
      toast(res.data.wishlisted ? "Đã thêm vào danh sách yêu thích" : "Đã bỏ khỏi danh sách yêu thích", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const handleShare = (platform: "fb" | "x" | "copy") => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    const text = `Xem thẻ Pokémon chính hãng ${product?.name} tại PokéVault!`;
    if (platform === "copy") {
      navigator.clipboard?.writeText(url);
      toast("Đã sao chép liên kết chia sẻ sản phẩm!");
    } else if (platform === "fb") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank");
    } else {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
    }
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-slate-500">Đang tải thông tin thẻ...</div>;
  }
  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-600 mb-4">Không tìm thấy sản phẩm này.</p>
        <Link href="/products" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">
          Quay lại kho thẻ
        </Link>
      </div>
    );
  }

  const outOfStock = !selectedVariant || selectedVariant.availableStock <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      {/* Breadcrumb */}
      <div className="text-xs text-slate-500 flex items-center gap-2">
        <Link href="/" className="hover:text-blue-600">Trang chủ</Link>
        <span>/</span>
        <Link href="/products" className="hover:text-blue-600">Sản phẩm</Link>
        <span>/</span>
        <span className="text-slate-800 font-semibold">{product.name}</span>
      </div>

      {/* Main Card Info */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 lg:p-8 grid lg:grid-cols-2 gap-10">
        {/* Left Image Showcase */}
        <div className="bg-gradient-to-b from-slate-50 to-slate-100 rounded-2xl p-8 flex flex-col items-center justify-center relative">
          <img
            src={product.baseImageUrl || "https://images.pokemontcg.io/sv3pt5/symbol.png"}
            alt={product.name}
            className="max-h-[440px] object-contain drop-shadow-2xl"
          />
          {selectedVariant?.certVerifyUrl && (
            <a
              href={selectedVariant.certVerifyUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold hover:bg-amber-200"
            >
              <Award className="w-4 h-4" />
              Tra cứu xác thực {selectedVariant.gradingCompany} Cert #{selectedVariant.certNumber}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Right Controls */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
              {PRODUCT_TYPE_LABEL[product.productType]}
            </span>
            {product.set && (
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                Set: {product.set.name}
              </span>
            )}
            {product.preorder && (
              <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold">
                PRE-ORDER • Dự kiến giao {product.expectedReleaseDate || "sớm nhất"}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight">{product.name}</h1>

          <div className="flex items-center gap-4 text-xs text-slate-500">
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {Number(product.ratingAvg || 5).toFixed(1)} ({product.reviewCount} đánh giá)
            </span>
            <span>|</span>
            <span>Đã bán: <strong>{product.soldCount}</strong></span>
            {selectedVariant && (
              <>
                <span>|</span>
                <span>SKU: <code className="bg-slate-100 px-1.5 py-0.5 rounded">{selectedVariant.sku}</code></span>
              </>
            )}
          </div>

          {/* Price */}
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-blue-600">{formatVnd(selectedVariant?.price)}</span>
              {selectedVariant?.originalPrice && selectedVariant.originalPrice > selectedVariant.price && (
                <span className="text-sm text-slate-400 line-through">{formatVnd(selectedVariant.originalPrice)}</span>
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Tình trạng kho:{" "}
              {outOfStock ? (
                <span className="text-rose-600 font-bold">Tạm hết hàng</span>
              ) : (
                <span className="text-emerald-600 font-bold">
                  Còn {selectedVariant?.availableStock} sản phẩm
                  {selectedVariant && selectedVariant.reservedStock > 0 ? ` (${selectedVariant.reservedStock} đang được giữ chỗ)` : ""}
                </span>
              )}
            </div>
          </div>

          {/* Variant Selector */}
          <div>
            <div className="text-xs font-bold text-slate-700 mb-2">
              Chọn phiên bản (Ngôn ngữ • Hiệu ứng • Tình trạng / Grade):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((v) => {
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => { setSelectedVariant(v); setQty(1); }}
                    className={`text-left p-3 rounded-xl border transition ${
                      active
                        ? "border-blue-600 bg-blue-50/70 ring-2 ring-blue-100"
                        : "border-slate-200 hover:border-slate-300 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">{v.summaryLabel}</span>
                      {active && <Check className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs font-extrabold text-blue-600">{formatVnd(v.price)}</span>
                      <span className="text-[11px] text-slate-500">Kho: {v.availableStock}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & CTA */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 font-bold"
              >
                -
              </button>
              <span className="px-4 py-2.5 text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(selectedVariant?.availableStock || 1, q + 1))}
                className="px-3.5 py-2.5 bg-slate-50 hover:bg-slate-100 font-bold"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={() => selectedVariant && addToCart(selectedVariant.id, qty)}
              className="flex-1 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:bg-slate-300"
            >
              <ShoppingCart className="w-4 h-4" /> Thêm vào giỏ hàng
            </button>

            <button
              disabled={outOfStock}
              onClick={async () => {
                if (!selectedVariant) return;
                await addToCart(selectedVariant.id, qty);
                if (user) router.push("/checkout");
              }}
              className="py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm disabled:bg-slate-300"
            >
              Mua ngay
            </button>
          </div>

          {/* Wishlist, Compare & Real Social Share */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <button
              onClick={handleToggleWishlist}
              className={`px-3 py-2 rounded-xl border font-semibold flex items-center gap-1.5 ${
                wishlisted ? "border-rose-300 bg-rose-50 text-rose-600" : "border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-rose-500" : ""}`} /> Yêu thích
            </button>
            <button
              onClick={() => toggleCompare(product.id)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold flex items-center gap-1.5"
            >
              <Scale className="w-4 h-4" /> So sánh
            </button>
            <div className="ml-auto flex items-center gap-1.5 text-slate-500">
              <Share2 className="w-3.5 h-3.5" />
              <button onClick={() => handleShare("fb")} className="px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">
                Facebook
              </button>
              <button onClick={() => handleShare("x")} className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200">
                X
              </button>
              <button onClick={() => handleShare("copy")} className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50">
                Copy link
              </button>
            </div>
          </div>

          {/* Packaging Trust Box */}
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <div className="font-bold flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-emerald-700" /> Cam kết kiểm định & Đóng gói chuẩn PokéVault 4 lớp
            </div>
            <p className="text-emerald-800/90">
              Penny Sleeve chống trầy → Toploader 35pt cứng → Kẹp bìa cứng 2 mặt → Bọc xốp hơi & tem niêm phong đồng kiểm.
            </p>
          </div>
        </div>
      </div>

      {/* Metadata & Description */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h2 className="font-extrabold text-lg">Mô tả chi tiết sản phẩm</h2>
          <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{product.description || product.shortDescription}</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6">
          <h2 className="font-extrabold text-lg mb-4 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" /> Thông số TCG
          </h2>
          <dl className="divide-y divide-slate-100 text-xs">
            <div className="py-2 flex justify-between"><dt className="text-slate-500">Phân loại</dt><dd className="font-semibold">{PRODUCT_TYPE_LABEL[product.productType]}</dd></div>
            {product.set && <div className="py-2 flex justify-between"><dt className="text-slate-500">Bộ (Set)</dt><dd className="font-semibold">{product.set.name}</dd></div>}
            {product.cardMetadata?.cardNumber && <div className="py-2 flex justify-between"><dt className="text-slate-500">Số thẻ</dt><dd className="font-semibold">#{product.cardMetadata.cardNumber}</dd></div>}
            {product.cardMetadata?.rarity && <div className="py-2 flex justify-between"><dt className="text-slate-500">Độ hiếm</dt><dd className="font-semibold text-amber-700">{product.cardMetadata.rarity}</dd></div>}
            {product.cardMetadata?.pokemonType && <div className="py-2 flex justify-between"><dt className="text-slate-500">Hệ Pokémon</dt><dd className="font-semibold">{product.cardMetadata.pokemonType}</dd></div>}
            {product.cardMetadata?.hp && <div className="py-2 flex justify-between"><dt className="text-slate-500">HP</dt><dd className="font-semibold">{product.cardMetadata.hp}</dd></div>}
            {product.cardMetadata?.artist && <div className="py-2 flex justify-between"><dt className="text-slate-500">Họa sĩ (Artist)</dt><dd className="font-semibold">{product.cardMetadata.artist}</dd></div>}
            {product.packCount && <div className="py-2 flex justify-between"><dt className="text-slate-500">Số Booster Pack</dt><dd className="font-semibold">{product.packCount} packs</dd></div>}
          </dl>
        </div>
      </div>

      {/* Verified Purchase Reviews */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-extrabold text-lg">Đánh giá từ khách đã mua hàng ({reviews.length})</h2>
          <span className="text-xs text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full font-semibold">
            Verified Purchase • Thưởng tới 900 PokéPoint khi đánh giá có ảnh/video
          </span>
        </div>
        {reviews.length === 0 ? (
          <p className="text-sm text-slate-500">Chưa có đánh giá nào. Hãy là người đầu tiên mua và chia sẻ trải nghiệm nhé!</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm">{r.userName}</div>
                  <div className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</div>
                </div>
                <div className="flex items-center gap-0.5 my-1">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-700">{r.content}</p>
                {r.imageUrls?.length > 0 && (
                  <div className="flex gap-2 mt-2">
                    {r.imageUrls.map((url, idx) => (
                      <img key={idx} src={url} alt="review" className="w-16 h-16 object-cover rounded-lg border" />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
