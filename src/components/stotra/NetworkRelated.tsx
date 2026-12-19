"use client";

import { useEffect, useRef } from "react";
import VCCatalog from "@/lib/vc-catalog";

/** Related products and consultations from the VastuCart network. Renders nothing until there is something to show. */
export function NetworkRelated({ context, placement = "stotra-related" }: { context: string; placement?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const c = VCCatalog.mount(ref.current, { endpoint: "/api/n", site: "stotra", placement, context, limit: 3 });
    return () => c.destroy();
  }, [context, placement]);
  return <div ref={ref} className="mt-8" />;
}
