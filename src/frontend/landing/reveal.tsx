"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/** Holds the animations inside it until it is scrolled into view, then plays them once. */
export function Reveal({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={["lp-reveal", seen && "is-seen", className].filter(Boolean).join(" ")}>
      {children}
    </div>
  );
}
