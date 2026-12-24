"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function ProgressBarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);

  const routeKey = `${pathname}?${searchParams?.toString() || ""}`;

  useEffect(() => {
    setVisible(true);
    setWidth(35);
    const t1 = setTimeout(() => setWidth(85), 70);
    const t2 = setTimeout(() => setWidth(100), 190);
    const t3 = setTimeout(() => {
      setVisible(false);
      setWidth(0);
    }, 340);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [routeKey]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 z-[100] h-[2px] pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-black transition-[width,opacity] duration-200 ease-out"
        style={{ width: `${width}%`, opacity: width === 100 ? 0 : 1 }}
      />
    </div>
  );
}

export default function RouteProgressBar() {
  return (
    <React.Suspense fallback={null}>
      <ProgressBarInner />
    </React.Suspense>
  );
}
