"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  /** 0-indexed current page */
  page: number;
  totalPages: number;
  totalElements: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
}

function buildPageList(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const pages: (number | "ellipsis")[] = [0];
  const start = Math.max(1, current - 1);
  const end = Math.min(total - 2, current + 1);

  if (start > 1) pages.push("ellipsis");
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 2) pages.push("ellipsis");
  pages.push(total - 1);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  totalElements,
  pageSize,
  onPageChange
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const startItem = totalElements === 0 ? 0 : page * pageSize + 1;
  const endItem = Math.min(totalElements, (page + 1) * pageSize);
  const items = buildPageList(page, safeTotalPages);

  const canPrev = page > 0;
  const canNext = page < safeTotalPages - 1;

  return (
    <div className="mt-10 pt-6 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-4">
      <div className="text-xs text-neutral-500">
        Hiển thị <strong className="text-black">{startItem}–{endItem}</strong> trong{" "}
        <strong className="text-black">{totalElements}</strong> sản phẩm
      </div>

      {safeTotalPages > 1 && (
      <nav aria-label="Phân trang sản phẩm" className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => canPrev && onPageChange(page - 1)}
          aria-label="Trang trước"
          className="h-9 px-2.5 inline-flex items-center gap-1 border border-neutral-300 bg-white text-xs font-medium text-black hover:border-black active:scale-95 disabled:opacity-35 disabled:hover:border-neutral-300 disabled:cursor-not-allowed cursor-pointer transition-[border-color,color,transform] duration-150"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Trước</span>
        </button>

        {items.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span key={`e-${idx}`} className="w-8 h-9 inline-flex items-center justify-center text-xs text-neutral-400 select-none">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              aria-current={page === entry ? "page" : undefined}
              onClick={() => onPageChange(entry)}
              className={`min-w-[36px] h-9 px-2.5 text-xs font-medium border cursor-pointer active:scale-95 transition-[background-color,border-color,color,transform] duration-150 ${
                page === entry
                  ? "bg-black text-white border-black"
                  : "bg-white border-neutral-300 text-black hover:border-black"
              }`}
            >
              {entry + 1}
            </button>
          )
        )}

        <button
          type="button"
          disabled={!canNext}
          onClick={() => canNext && onPageChange(page + 1)}
          aria-label="Trang sau"
          className="h-9 px-2.5 inline-flex items-center gap-1 border border-neutral-300 bg-white text-xs font-medium text-black hover:border-black active:scale-95 disabled:opacity-35 disabled:hover:border-neutral-300 disabled:cursor-not-allowed cursor-pointer transition-[border-color,color,transform] duration-150"
        >
          <span className="hidden sm:inline">Sau</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </nav>
      )}
    </div>
  );
}
