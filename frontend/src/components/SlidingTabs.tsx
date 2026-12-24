"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
}

interface SlidingTabsProps<T extends string = string> {
  tabs: TabOption<T>[];
  activeId: T;
  onChange: (id: T) => void;
  variant?: "underline" | "pill";
  className?: string;
}

export default function SlidingTabs<T extends string = string>({
  tabs,
  activeId,
  onChange,
  variant = "underline",
  className = ""
}: SlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false
  });

  const measure = () => {
    const container = containerRef.current;
    const activeBtn = buttonRefs.current[activeId];
    if (!container || !activeBtn) return;
    setIndicator({
      left: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true
    });
  };

  useLayoutEffect(() => {
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, tabs.length]);

  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId]);

  if (variant === "pill") {
    return (
      <div
        ref={containerRef}
        role="tablist"
        className={`relative inline-flex items-center p-1 bg-neutral-100 border border-neutral-200 overflow-x-auto no-scrollbar max-w-full ${className}`}
      >
        {indicator.ready && (
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 bg-black transition-[transform,width] duration-[220ms] ease-out pointer-events-none"
            style={{
              width: indicator.width,
              transform: `translateX(${indicator.left - 4}px)`
            }}
          />
        )}
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              ref={(el) => { buttonRefs.current[tab.id] = el; }}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onChange(tab.id)}
              className={`relative z-10 px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 ${
                active ? "text-white" : "text-neutral-600 hover:text-black"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`relative flex items-center gap-6 border-b border-neutral-200 overflow-x-auto no-scrollbar ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => { buttonRefs.current[tab.id] = el; }}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-200 ${
              active ? "text-black" : "text-neutral-500 hover:text-black"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
      {indicator.ready && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[2px] bg-black transition-[transform,width] duration-[220ms] ease-out pointer-events-none"
          style={{
            width: indicator.width,
            transform: `translateX(${indicator.left}px)`
          }}
        />
      )}
    </div>
  );
}
