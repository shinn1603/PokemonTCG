"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { StorePolicy } from "@/lib/types";
import { useApp } from "@/context/AppContext";

export default function PoliciesPage() {
  const { storeConfig } = useApp();
  const [policies, setPolicies] = useState<StorePolicy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = `Chính sách cửa hàng | ${storeConfig?.storeName || "PokéVault Store"}`;
  }, [storeConfig?.storeName]);

  useEffect(() => {
    apiFetch<StorePolicy[]>("/api/v1/storefront/policies")
      .then((res) => setPolicies(res.data || []))
      .catch(() => setPolicies(storeConfig?.policies || []))
      .finally(() => setLoading(false));
  }, [storeConfig?.policies]);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">
      <div className="text-xs text-neutral-500">
        <Link href="/" className="hover:text-black">Trang chủ</Link>
        <span className="mx-2">/</span>
        <span className="text-black">Chính sách cửa hàng</span>
      </div>

      <div className="border-b border-neutral-200 pb-5 space-y-2">
        <h1 className="text-2xl font-semibold text-black">
          Chính sách &amp; Cam kết {storeConfig?.storeName || "PokéVault Store"}
        </h1>
        <p className="text-xs text-neutral-500">
          Áp dụng cho toàn bộ đơn hàng thẻ lẻ (Singles), hộp nguyên seal (Sealed), thẻ chấm điểm (PSA/BGS/CGC) và phụ kiện TCG.
        </p>
        {policies.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2 text-xs">
            {policies.map((p) => (
              <a
                key={p.id}
                href={`#${p.slug}`}
                className="px-3 py-1.5 border border-neutral-300 hover:border-black text-black transition-colors"
              >
                {p.title}
              </a>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2.5 border-b border-neutral-200 pb-6">
              <div className="h-5 w-1/3 bg-neutral-100 animate-pulse" />
              <div className="h-3 w-full bg-neutral-100 animate-pulse" />
              <div className="h-3 w-5/6 bg-neutral-100 animate-pulse" />
            </div>
          ))}
        </div>
      ) : policies.length === 0 ? (
        <div className="border border-neutral-200 p-10 text-center text-sm text-neutral-500">
          Chưa có nội dung chính sách nào được cấu hình.
        </div>
      ) : (
        policies.map((p, idx) => {
          const lines = p.content
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);
          return (
            <section
              key={p.id}
              id={p.slug}
              className={`scroll-mt-32 space-y-3 text-sm text-neutral-700 leading-relaxed ${
                idx < policies.length - 1 ? "border-b border-neutral-200 pb-8" : ""
              }`}
            >
              <h2 className="text-base font-semibold uppercase tracking-wide text-black">
                {idx + 1}. {p.title}
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                {lines.map((line, i) => (
                  <li key={i}>{line}</li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
