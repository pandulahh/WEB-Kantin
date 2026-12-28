"use client";

import Link from "next/link";
import { Check } from "lucide-react";

export function StepIndicator({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    { num: 1, label: "Pilih", href: "/menu" },
    { num: 2, label: "Keranjang", href: "/keranjang" },
    { num: 3, label: "Bayar", href: "/checkout" },
  ];

  return (
    <nav aria-label="Langkah pemesanan" className="mb-6">
      <ol className="flex items-center justify-center gap-2 sm:gap-4">
        {steps.map((s, idx) => {
          const isActive = s.num === current;
          const isDone = s.num < current;
          return (
            <li key={s.num} className="flex items-center gap-2 sm:gap-4">
              <Link
                href={s.href}
                className={`inline-flex items-center gap-2 rounded-[12px] px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-[#145A45] text-white border border-[#145A45]"
                    : isDone
                    ? "bg-[#24A879] text-white"
                    : "bg-white text-[#5A6B62] border border-[#29352F]/15"
                }`}
              >
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-[12px] bg-white/90 text-xs font-bold text-[#145A45]">
                  {isDone ? <Check className="w-3.5 h-3.5" strokeWidth={2.2} /> : s.num}
                </span>
                <span>{s.label}</span>
              </Link>
              {idx < steps.length - 1 && (
                <span className="text-[#145A45]/40 font-semibold" aria-hidden="true">
                  →
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
