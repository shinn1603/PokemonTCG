"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  Heart,
  Scale,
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
      toast("Bạn cần đăng nhập để lưu sản phẩm yêu thích.", "error");
      return;
    }
    if (!product) return;
    try {
      const res = await apiFetch<{ wishlisted: boolean }>(`/api/v1/catalog/wishlist/${product.id}`, { method: "POST" });
      setWishlisted(res.data.wishlisted);
      toast(res.data.wishlisted ? "Đã lưu vào danh sách yêu thích." : "Đã bỏ khỏi danh sách yêu thích.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const handleShare = (platform: "fb" | "x" | "copy") => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    const text = `Xem ${product?.name} trên PokéVault`;
    if (platform === "copy") {
      navigator.clipboard?.writeText(url);
      toast("Đã sao chép đường link sản phẩm.");
    } else if (platform === "fb") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank");
    } else {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
    }
  };

  if (loading) {
    return <div className="max-w-7xl mx-auto px-4 py-16 text-center text-stone-500">Đang tải thông tin sản phẩm...</div>;
  }
  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-stone-600 mb-4">Không tìm thấy sản phẩm này.</p>
        <Link href="/products" className="px-4 py-2 rounded-xl bg-[#1C1917] text-white text-sm font-bold">
          Về danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const outOfStock = !selectedVariant || selectedVariant.availableStock <= 0;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-10">
      <div className="text-xs text-stone-500 flex items-center gap-2">
        <Link href="/" className="hover:text-[#C12B2B]">Trang chủ</Link>
        <span>/</span>
        <Link href="/products" className="hover:text-[#C12B2B]">Sản phẩm</Link>
        <span>/</span>
        <span className="text-stone-800 font-semibold">{product.name}</span>
      </div>

      <div className="bg-white rounded-3xl border border-[#E7E2D8] p-6 lg:p-8 grid lg:grid-cols-2 gap-10">
        <div className="bg-[#F4F1EA] rounded-2xl p-8 flex flex-col items-center justify-center">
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
              className="mt-5 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] text-xs font-bold hover:bg-amber-200 transition"
            >
              <Award className="w-4 h-4" />
              Check mã {selectedVariant.gradingCompany} #{selectedVariant.certNumber}
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-[#F7F5F0] border border-[#E5DFD5] text-stone-700 text-xs font-semibold">
              {PRODUCT_TYPE_LABEL[product.productType]}
            </span>
            {product.set && (
              <span className="px-2.5 py-1 rounded-lg bg-[#FEF9EC] border border-[#F3DFA2] text-[#9A6700] text-xs font-semibold">
                {product.set.name}
              </span>
            )}
            {product.preorder && (
              <span className="px-2.5 py-1 rounded-lg bg-[#1C1917] text-amber-300 text-xs font-bold">
                Đặt trước • Dự kiến về {product.expectedReleaseDate || "sớm nhất"}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-stone-900 leading-tight">{product.name}</h1>

          <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500">
            <span className="flex items-center gap-1 font-semibold text-amber-700">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {Number(product.ratingAvg || 5).toFixed(1)} ({product.reviewCount} đánh giá)
            </span>
            <span>•</span>
            <span>Đã bán {product.soldCount}</span>
            {selectedVariant && (
              <>
                <span>•</span>
                <span>Mã: <code className="bg-[#F7F5F0] px-1.5 py-0.5 rounded text-stone-700">{selectedVariant.sku}</code></span>
              </>
            )}
          </div>

          <div className="bg-[#FAF9F6] rounded-2xl p-4 border border-[#E7E2D8]">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-black text-[#C12B2B]">{formatVnd(selectedVariant?.price)}</span>
              {selectedVariant?.originalPrice && selectedVariant.originalPrice > selectedVariant.price && (
                <span className="text-sm text-stone-400 line-through">{formatVnd(selectedVariant.originalPrice)}</span>
              )}
            </div>
            <div className="text-xs text-stone-500 mt-1">
              {outOfStock ? (
                <span className="text-[#C12B2B] font-bold">Tạm hết hàng</span>
              ) : (
                <span className="text-emerald-700 font-semibold">
                  Sẵn kho {selectedVariant?.availableStock} cái
                  {selectedVariant && selectedVariant.reservedStock > 0 ? ` (${selectedVariant.reservedStock} đang giữ chỗ thanh toán)` : ""}
                </span>
              )}
            </div>
          </div>

          <div>
            <div className="text-xs font-bold text-stone-700 mb-2">Chọn phân loại:</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {product.variants.map((v) => {
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => { setSelectedVariant(v); setQty(1); }}
                    className={`text-left p-3 rounded-xl border transition ${
                      active
                        ? "border-[#C12B2B] bg-[#FDF2F2]/70 ring-1 ring-[#C12B2B]"
                        : "border-[#E5DFD5] hover:border-stone-400 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-stone-900">{v.summaryLabel}</span>
                      {active && <Check className="w-4 h-4 text-[#C12B2B]" />}
                    </div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs font-extrabold text-[#C12B2B]">{formatVnd(v.price)}</span>
                      <span className="text-[11px] text-stone-500">Còn {v.availableStock}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="flex items-center border border-[#E5DFD5] rounded-xl overflow-hidden bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2.5 bg-[#FAF9F6] hover:bg-stone-100 font-bold"
              >
                -
              </button>
              <span className="px-4 py-2.5 text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(selectedVariant?.availableStock || 1, q + 1))}
                className="px-3.5 py-2.5 bg-[#FAF9F6] hover:bg-stone-100 font-bold"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={() => selectedVariant && addToCart(selectedVariant.id, qty)}
              className="flex-1 py-3 px-5 rounded-xl bg-[#1C1917] hover:bg-stone-800 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:bg-stone-300 transition"
            >
              <ShoppingBag className="w-4 h-4" /> Thêm vào giỏ
            </button>

            <button
              disabled={outOfStock}
              onClick={async () => {
                if (!selectedVariant) return;
                await addToCart(selectedVariant.id, qty);
                if (user) router.push("/checkout");
              }}
              className="py-3 px-5 rounded-xl bg-[#C12B2B] hover:bg-[#9E1F1F] text-white font-bold text-sm disabled:bg-stone-300 transition"
            >
              Mua ngay
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <button
              onClick={handleToggleWishlist}
              className={`px-3 py-2 rounded-xl border font-semibold flex items-center gap-1.5 ${
                wishlisted ? "border-red-300 bg-red-50 text-[#C12B2B]" : "border-[#E5DFD5] text-stone-600 hover:bg-[#F7F5F0]"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-[#C12B2B]" : ""}`} /> Lưu yêu thích
            </button>
            <button
              onClick={() => toggleCompare(product.id)}
              className="px-3 py-2 rounded-xl border border-[#E5DFD5] text-stone-600 hover:bg-[#F7F5F0] font-semibold flex items-center gap-1.5"
            >
              <Scale className="w-4 h-4" /> So sánh
            </button>
            <div className="ml-auto flex items-center gap-1.5 text-stone-500">
              <Share2 className="w-3.5 h-3.5" />
              <button onClick={() => handleShare("fb")} className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] text-stone-700 font-medium hover:bg-stone-200">
                Facebook
              </button>
              <button onClick={() => handleShare("x")} className="px-2.5 py-1.5 rounded-lg bg-[#F7F5F0] text-stone-700 font-medium hover:bg-stone-200">
                X
              </button>
              <button onClick={() => handleShare("copy")} className="px-2.5 py-1.5 rounded-lg border border-[#E5DFD5] hover:bg-[#F7F5F0]">
                Copy link
              </button>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F7F5F0] border border-[#E5DFD5] text-xs text-stone-700 space-y-1">
            <div className="font-bold text-stone-900 flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-emerald-700" /> Cách shop đóng gói thẻ
            </div>
            <p>
              Mỗi lá bài đều bọc sleeve, cho vào toploader 35pt, kẹp giữa hai miếng bìa cứng rồi mới quấn chống sốc để giao tới tay không bị cong hay cấn góc.
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-[#E7E2D8] p-6 space-y-3">
          <h2 className="font-extrabold text-lg text-stone-900">Thông tin sản phẩm</h2>
          <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">{product.description || product.shortDescription}</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
          <h2 className="font-extrabold text-lg mb-4 text-stone-900">Chi tiết lá bài</h2>
          <dl className="divide-y divide-stone-100 text-xs">
            <div className="py-2 flex justify-between"><dt className="text-stone-500">Loại</dt><dd className="font-semibold">{PRODUCT_TYPE_LABEL[product.productType]}</dd></div>
            {product.set && <div className="py-2 flex justify-between"><dt className="text-stone-500">Set</dt><dd className="font-semibold">{product.set.name}</dd></div>}
            {product.cardMetadata?.cardNumber && <div className="py-2 flex justify-between"><dt className="text-stone-500">Số thứ tự</dt><dd className="font-semibold">#{product.cardMetadata.cardNumber}</dd></div>}
            {product.cardMetadata?.rarity && <div className="py-2 flex justify-between"><dt className="text-stone-500">Độ hiếm</dt><dd className="font-semibold text-[#9A6700]">{product.cardMetadata.rarity}</dd></div>}
            {product.cardMetadata?.pokemonType && <div className="py-2 flex justify-between"><dt className="text-stone-500">Hệ</dt><dd className="font-semibold">{product.cardMetadata.pokemonType}</dd></div>}
            {product.cardMetadata?.hp && <div className="py-2 flex justify-between"><dt className="text-stone-500">HP</dt><dd className="font-semibold">{product.cardMetadata.hp}</dd></div>}
            {product.cardMetadata?.artist && <div className="py-2 flex justify-between"><dt className="text-stone-500">Họa sĩ</dt><dd className="font-semibold">{product.cardMetadata.artist}</dd></div>}
            {product.packCount && <div className="py-2 flex justify-between"><dt className="text-stone-500">Số pack trong hộp</dt><dd className="font-semibold">{product.packCount} pack</dd></div>}
          </dl>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E7E2D8] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="font-extrabold text-lg text-stone-900">Đánh giá từ người đã mua ({reviews.length})</h2>
          <span className="text-xs text-[#9A6700] bg-[#FEF9EC] border border-[#F3DFA2] px-3 py-1 rounded-full font-semibold">
            Đánh giá kèm ảnh/video được tặng tới 900 Xu
          </span>
        </div>
        {reviews.length === 0 ? (
          <p className="text-sm text-stone-500">Chưa có đánh giá nào cho sản phẩm này.</p>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="border-t border-stone-100 pt-4">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-sm text-stone-900">{r.userName}</div>
                  <div className="text-xs text-stone-400">{formatDateTime(r.createdAt)}</div>
                </div>
                <div className="flex items-center gap-0.5 my-1">
                  {Array.from({ length: r.rating }).map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-stone-700">{r.content}</p>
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
