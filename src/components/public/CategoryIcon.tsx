"use client";

import { Cookie, LayoutGrid, PencilRuler, Utensils } from "lucide-react";

export function CategoryIcon({
  name,
  className = "w-5 h-5",
}: {
  name: string;
  className?: string;
}) {
  const props = { className, strokeWidth: 1.75 };
  switch (name) {
    case "utensils":
      return <Utensils {...props} />;
    case "cookie":
      return <Cookie {...props} />;
    case "pencil-ruler":
      return <PencilRuler {...props} />;
    default:
      return <LayoutGrid {...props} />;
  }
}
