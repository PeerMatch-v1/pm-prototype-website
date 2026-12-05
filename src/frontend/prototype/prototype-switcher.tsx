"use client";

// PROTOTYPE: throwaway. A floating bar that flips between UI variants through a search param.
// Hidden in production builds.

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

export type Variants = Record<string, string>;

/** The variant in the address, or the first one. Production always gets the first one. */
export function useVariant(param: string, variants: Variants) {
  const keys = Object.keys(variants);
  const asked = useSearchParams().get(param) ?? "";
  if (process.env.NODE_ENV === "production") return keys[0];
  return keys.includes(asked) ? asked : keys[0];
}

type Props = {
  param: string;
  label: string;
  variants: Variants;
  /** Arrow keys cycle this bar; with Shift held, for the second bar on the page. */
  shift?: boolean;
  /** Stacks the bar above another one. */
  level?: number;
};

export function PrototypeSwitcher({ param, label, variants, shift = false, level = 0 }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const current = useVariant(param, variants);
  const keys = Object.keys(variants);

  function go(step: number) {
    const next = keys[(keys.indexOf(current) + step + keys.length) % keys.length];
    const params = new URLSearchParams(searchParams.toString());
    params.set(param, next);
    router.replace(`${pathname}?${params}`, { scroll: false });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      if (event.shiftKey !== shift || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select, [contenteditable]")) return;
      go(event.key === "ArrowLeft" ? -1 : 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (process.env.NODE_ENV === "production") return null;

  return (
    <div
      role="toolbar"
      aria-label={`${label} prototype variants`}
      style={{
        position: "fixed",
        zIndex: 9999,
        left: "50%",
        bottom: 16 + level * 52,
        translate: "-50% 0",
        display: "flex",
        alignItems: "center",
        gap: 4,
        padding: 4,
        borderRadius: 999,
        background: "#FF2E88",
        color: "#fff",
        font: "600 13px/1 system-ui, sans-serif",
        boxShadow: "0 8px 24px rgba(0,0,0,.35)",
        whiteSpace: "nowrap",
      }}
    >
      <SwitchButton onClick={() => go(-1)} label="Previous variant">
        ←
      </SwitchButton>
      <span style={{ padding: "0 10px", minWidth: 230, textAlign: "center" }}>
        {label}: {current} · {variants[current]}
        <small style={{ opacity: 0.7, marginLeft: 6 }}>{shift ? "⇧←→" : "←→"}</small>
      </span>
      <SwitchButton onClick={() => go(1)} label="Next variant">
        →
      </SwitchButton>
    </div>
  );
}

function SwitchButton({ onClick, label, children }: { onClick: () => void; label: string; children: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{
        width: 32,
        height: 32,
        border: 0,
        borderRadius: 999,
        background: "rgba(255,255,255,.2)",
        color: "#fff",
        font: "700 16px/1 system-ui",
        cursor: "pointer",
      }}
    >
      {children}
    </button>
  );
}
