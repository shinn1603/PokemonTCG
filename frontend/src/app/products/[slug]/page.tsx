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
  Check
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { ProductDetail, ProductSummary, ProductVariant } from "@/lib/types";
import { formatDateTime, formatVnd, PRODUCT_TYPE_LABEL } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import SlidingTabs from "@/components/SlidingTabs";

const IMAGE_TYPE_LABEL: Record<string, string> = {
  STOCK_ART: "Ảnh mẫu",
  REAL_FRONT: "Mặt trước",
  REAL_BACK: "Mặt sau",
  PACKAGING: "Đóng gói"
};

const PACKING_NOTE_BY_TYPE: Record<ProductDetail["productType"], string> = {
  SINGLE: "Thẻ lẻ được bọc sleeve, đặt trong toploader 35pt, cố định bìa cứng hai mặt và bọc chống sốc trước khi giao.",
  GRADED: "Slab được bọc túi chống trầy, đệm xốp hơi nhiều lớp và đóng hộp cứng riêng có tem niêm phong khi vận chuyển.",
  SEALED: "Hộp và gói bài giữ nguyên seal nhà máy, bọc chống sốc và đóng thùng carton cứng bảo vệ góc hộp.",
  ACCESSORY: "Phụ kiện nguyên hộp hoặc bao bì gốc, đệm chống sốc và đóng thùng carton cứng trước khi bàn giao đơn vị vận chuyển."
};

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
  const [activeImageUrl, setActiveImageUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [loading, setLoading] = useState(true);
  const [detailTab, setDetailTab] = useState<"desc" | "specs" | "reviews">("desc");

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiFetch<ProductDetail>(`/api/v1/catalog/products/${slug}`)
      .then((res) => {
        setProduct(res.data);
        setActiveImageUrl(res.data.baseImageUrl || res.data.images?.[0]?.url || "https://images.pokemontcg.io/sv3pt5/symbol.png");
        const firstAvail = res.data.variants.find((v) => v.availableStock > 0) || res.data.variants[0] || null;
        setSelectedVariant(firstAvail);
        return apiFetch<ReviewItem[]>(`/api/v1/reviews/product/${res.data.id}`);
      })
      .then((revRes) => setReviews(revRes.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!user || !product) {
      setWishlisted(false);
      return;
    }
    apiFetch<ProductSummary[]>("/api/v1/catalog/wishlist")
      .then((res) => {
        setWishlisted((res.data || []).some((p) => p.id === product.id));
      })
      .catch(() => {});
  }, [user, product]);

  const handleToggleWishlist = async () => {
    if (!user) {
      toast("Vui lòng đăng nhập để lưu sản phẩm yêu thích.", "error");
      return;
    }
    if (!product) return;
    try {
      const res = await apiFetch<{ wishlisted: boolean }>(`/api/v1/catalog/wishlist/${product.id}`, { method: "POST" });
      setWishlisted(res.data.wishlisted);
      toast(res.data.wishlisted ? "Đã thêm vào danh sách yêu thích." : "Đã bỏ khỏi danh sách yêu thích.", "info");
    } catch (e: unknown) {
      toast((e as Error).message, "error");
    }
  };

  const handleShare = async (platform: "fb" | "x" | "copy") => {
    if (typeof window === "undefined") return;
    const url = window.location.href;
    const text = `${product?.name} - PokéVault`;
    if (platform === "copy") {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
        } else {
          throw new Error("Clipboard API unavailable");
        }
      } catch {
        const input = document.createElement("textarea");
        input.value = url;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        document.execCommand("copy");
        document.body.removeChild(input);
      }
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
      toast("Đã sao chép liên kết sản phẩm.", "success");
    } else if (platform === "fb") {
      window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank");
    } else {
      window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, "_blank");
    }
  };

  if (loading) {
    return <div className="max-w-[1280px] mx-auto px-4 py-16 text-center text-sm text-neutral-500">Đang tải sản phẩm...</div>;
  }
  if (!product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-neutral-600">Không tìm thấy sản phẩm.</p>
        <Link href="/products" className="inline-block px-5 py-2.5 bg-black text-white text-xs font-medium">
          Xem tất cả sản phẩm
        </Link>
      </div>
    );
  }

  const outOfStock = !selectedVariant || selectedVariant.availableStock <= 0;
  const actualReviewCount = reviews.length;
  const actualRatingAvg =
    actualReviewCount > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / actualReviewCount : null;

  const gallery = (() => {
    const seen = new Set<string>();
    const list: { url: string; label: string }[] = [];
    if (product.baseImageUrl) {
      seen.add(product.baseImageUrl);
      list.push({ url: product.baseImageUrl, label: "Ảnh chính" });
    }
    for (const img of product.images || []) {
      if (img.url && !seen.has(img.url)) {
        seen.add(img.url);
        list.push({ url: img.url, label: IMAGE_TYPE_LABEL[img.imageType] || "Ảnh" });
      }
    }
    return list;
  })();

  const displayedImg = activeImageUrl || gallery[0]?.url || "https://images.pokemontcg.io/sv3pt5/symbol.png";

  return (
    <div className="max-w-[1280px] mx-auto px-4 py-8 space-y-12">
      {/* Breadcrumb */}
      <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-2">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span>/</span>
        <Link href="/products" className="hover:text-black">Tất cả sản phẩm</Link>
        <span>/</span>
        <span className="text-black">{product.name}</span>
      </div>

      {/* Main Two-Column Product Block */}
      <div className="grid lg:grid-cols-2 gap-10 items-start">
        <div className="space-y-3">
          <div className="bg-[#FAFAFA] border border-neutral-200 aspect-square flex flex-col items-center justify-center p-10 relative">
            {product.preorder && (
              <span className="absolute top-4 left-4 px-2.5 py-1 bg-black text-white text-[11px] font-medium">
                Sắp về {product.expectedReleaseDate ? `· ${product.expectedReleaseDate}` : ""}
              </span>
            )}
            <img
              src={displayedImg}
              alt={product.name}
              className="max-h-[420px] max-w-full object-contain transition-opacity duration-200"
            />
            {selectedVariant?.certVerifyUrl && (
              <a
                href={selectedVariant.certVerifyUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-6 inline-flex items-center gap-1.5 px-3.5 py-2 border border-neutral-300 bg-white text-black text-xs font-medium hover:border-black"
              >
                Tra cứu chứng nhận {selectedVariant.gradingCompany} #{selectedVariant.certNumber}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>

          {gallery.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {gallery.map((item) => {
                const active = item.url === displayedImg;
                return (
                  <button
                    key={item.url}
                    type="button"
                    onClick={() => setActiveImageUrl(item.url)}
                    className={`p-1.5 border bg-[#FAFAFA] cursor-pointer transition-colors duration-150 ${
                      active ? "border-black" : "border-neutral-200 hover:border-neutral-400"
                    }`}
                    title={item.label}
                  >
                    <img src={item.url} alt={item.label} className="w-16 h-16 object-contain" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="space-y-2 border-b border-neutral-200 pb-5">
            <div className="text-xs text-neutral-500">
              {PRODUCT_TYPE_LABEL[product.productType]}
              {product.set ? ` · ${product.set.name}` : ""}
            </div>
            <h1 className="text-2xl font-semibold text-black leading-snug">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-500 pt-1">
              {actualReviewCount > 0 && actualRatingAvg !== null ? (
                <span className="flex items-center gap-1 text-black font-medium">
                  <Star className="w-3.5 h-3.5 fill-black text-black" />
                  {actualRatingAvg.toFixed(1)} ({actualReviewCount} đánh giá)
                </span>
              ) : (
                <span>Chưa có đánh giá</span>
              )}
              <span>|</span>
              <span>Đã bán {product.soldCount}</span>
              {selectedVariant && (
                <>
                  <span>|</span>
                  <span>SKU: {selectedVariant.sku}</span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-bold text-black">{formatVnd(selectedVariant?.price)}</span>
              {selectedVariant?.originalPrice && selectedVariant.originalPrice > selectedVariant.price && (
                <span className="text-sm text-neutral-400 line-through">{formatVnd(selectedVariant.originalPrice)}</span>
              )}
            </div>
            <div className="text-xs">
              {outOfStock ? (
                <span className="text-neutral-500 font-medium">Hết hàng</span>
              ) : (
                <span className="text-neutral-700">
                  Còn {selectedVariant?.availableStock} sản phẩm
                  {selectedVariant && selectedVariant.reservedStock > 0
                    ? ` (${selectedVariant.reservedStock} đang giữ chờ thanh toán)`
                    : ""}
                </span>
              )}
            </div>
          </div>

          {/* Variant Selector */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wide text-black">Phân loại</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {product.variants.map((v) => {
                const active = selectedVariant?.id === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => { setSelectedVariant(v); setQty(1); }}
                    className={`text-left p-3 border transition-colors ${
                      active
                        ? "border-black bg-[#FAFAFA]"
                        : "border-neutral-200 hover:border-neutral-400 bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-black">{v.summaryLabel}</span>
                      {active && <Check className="w-3.5 h-3.5 text-black shrink-0" />}
                    </div>
                    <div className="flex items-center justify-between mt-1 text-xs">
                      <span className="font-semibold text-black">{formatVnd(v.price)}</span>
                      <span className="text-neutral-500">Còn {v.availableStock}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Qty & CTA */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex items-center border border-neutral-300 bg-white">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="w-10 h-11 text-sm hover:bg-neutral-100"
              >
                -
              </button>
              <span className="w-10 text-center text-sm font-medium">{qty}</span>
              <button
                onClick={() => setQty((q) => Math.min(selectedVariant?.availableStock || 1, q + 1))}
                className="w-10 h-11 text-sm hover:bg-neutral-100"
              >
                +
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={() => selectedVariant && addToCart(selectedVariant.id, qty)}
              className="flex-1 h-11 px-5 border border-black bg-white hover:bg-neutral-100 text-black text-xs font-medium uppercase tracking-wide flex items-center justify-center gap-2 disabled:opacity-40"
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
              className="flex-1 h-11 px-5 bg-black hover:bg-neutral-800 text-white text-xs font-medium uppercase tracking-wide disabled:bg-neutral-300"
            >
              Mua ngay
            </button>
          </div>

          {/* Secondary actions */}
          <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-neutral-200 text-xs text-neutral-600">
            <button onClick={handleToggleWishlist} className="inline-flex items-center gap-1.5 hover:text-black">
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-black text-black" : ""}`} />
              {wishlisted ? "Đã lưu yêu thích" : "Yêu thích"}
            </button>
            <button onClick={() => toggleCompare(product.id)} className="inline-flex items-center gap-1.5 hover:text-black">
              <Scale className="w-4 h-4" /> So sánh
            </button>
            <div className="ml-auto flex items-center gap-2">
              <Share2 className="w-3.5 h-3.5 text-neutral-400" />
              <button onClick={() => handleShare("fb")} className="hover:text-black">Facebook</button>
              <span className="text-neutral-300">/</span>
              <button onClick={() => handleShare("x")} className="hover:text-black">X</button>
              <span className="text-neutral-300">/</span>
              <button onClick={() => handleShare("copy")} className="cursor-pointer inline-flex items-center gap-1 hover:text-black">
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-black" />
                    <span className="font-medium text-black">Đã sao chép</span>
                  </>
                ) : (
                  "Sao chép link"
                )}
              </button>
            </div>
          </div>

          {/* Packing standard note */}
          <div className="p-4 bg-[#FAFAFA] border border-neutral-200 text-xs text-neutral-600 space-y-1">
            <div className="font-semibold text-black">Quy cách đóng gói</div>
            <p>{PACKING_NOTE_BY_TYPE[product.productType]}</p>
          </div>
        </div>
      </div>

      {/* Tabbed Description, Specs & Reviews */}
      <div className="pt-6 space-y-6">
        <SlidingTabs
          tabs={[
            { id: "desc", label: "Mô tả sản phẩm" },
            { id: "specs", label: "Thông số thẻ" },
            { id: "reviews", label: `Đánh giá (${reviews.length})` }
          ]}
          activeId={detailTab}
          onChange={setDetailTab}
          variant="underline"
        />

        {detailTab === "desc" && (
          <div key="desc" className="bg-white/85 border border-neutral-200 p-6 animate-tab-panel">
            <p className="text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
              {product.description || product.shortDescription}
            </p>
          </div>
        )}

        {detailTab === "specs" && (
          <div key="specs" className="bg-white/85 border border-neutral-200 p-6 animate-tab-panel">
            <dl className="divide-y divide-neutral-200 text-xs max-w-xl">
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-neutral-500">Danh mục</dt>
                <dd className="font-medium text-black">{PRODUCT_TYPE_LABEL[product.productType]}</dd>
              </div>
              {product.set && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Bộ mở rộng</dt>
                  <dd className="font-medium text-black">{product.set.name}</dd>
                </div>
              )}
              {product.cardMetadata?.cardNumber && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Số thẻ</dt>
                  <dd className="font-medium text-black">#{product.cardMetadata.cardNumber}</dd>
                </div>
              )}
              {product.cardMetadata?.rarity && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Độ hiếm</dt>
                  <dd className="font-medium text-black">{product.cardMetadata.rarity}</dd>
                </div>
              )}
              {product.cardMetadata?.pokemonType && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Hệ</dt>
                  <dd className="font-medium text-black">{product.cardMetadata.pokemonType}</dd>
                </div>
              )}
              {product.cardMetadata?.hp && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">HP</dt>
                  <dd className="font-medium text-black">{product.cardMetadata.hp}</dd>
                </div>
              )}
              {product.cardMetadata?.artist && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Họa sĩ</dt>
                  <dd className="font-medium text-black">{product.cardMetadata.artist}</dd>
                </div>
              )}
              {product.packCount && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-500">Số gói</dt>
                  <dd className="font-medium text-black">{product.packCount} pack</dd>
                </div>
              )}
            </dl>
          </div>
        )}

        {detailTab === "reviews" && (
          <div key="reviews" className="bg-white/85 border border-neutral-200 p-6 space-y-4 animate-tab-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-black">
                Đánh giá từ người mua ({reviews.length})
              </h2>
              <span className="text-xs text-neutral-500">
                Đánh giá đơn đã mua kèm hình ảnh hoặc video nhận tối đa 900 điểm
              </span>
            </div>

            {reviews.length === 0 ? (
              <p className="text-sm text-neutral-500 py-4">Chưa có đánh giá nào.</p>
            ) : (
              <div className="divide-y divide-neutral-200 border-t border-neutral-200">
                {reviews.map((r) => (
                  <div key={r.id} className="py-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-black">{r.userName}</span>
                      <span className="text-neutral-400">{formatDateTime(r.createdAt)}</span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-black text-black" />
                      ))}
                    </div>
                    <p className="text-sm text-neutral-700">{r.content}</p>
                    {r.imageUrls?.length > 0 && (
                      <div className="flex gap-2 pt-1">
                        {r.imageUrls.map((url, idx) => (
                          <img key={idx} src={url} alt="review" className="w-16 h-16 object-cover border border-neutral-200" />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
