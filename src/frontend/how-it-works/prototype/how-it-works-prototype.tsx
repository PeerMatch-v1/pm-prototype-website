"use client";

// PROTOTYPE: throwaway. Three variants of the How it works page, switchable via ?variant= on /prototype/how-it-works.

import { PrototypeSwitcher, useVariant } from "@/frontend/prototype/prototype-switcher";
import { VariantA } from "./variant-a";
import { VariantB } from "./variant-b";
import { VariantC } from "./variant-c";

const VARIANTS = {
  A: "Guided tour, dark blueprint",
  B: "Illustrated map, play a submission",
  C: "Chapters, one diagram each",
};

export function HowItWorksPrototype() {
  const variant = useVariant("variant", VARIANTS);
  return (
    <>
      {variant === "A" && <VariantA />}
      {variant === "B" && <VariantB />}
      {variant === "C" && <VariantC />}
      <PrototypeSwitcher param="variant" label="How it works" variants={VARIANTS} />
    </>
  );
}
