"use client";

import { useEffect, useRef } from "react";
import VCCatalog from "@/lib/vc-catalog";

/** Related products and consultations from the VastuCart network. Renders nothing until there is something to show. */
export function NetworkRelated({ context, topic, placement = "stotra-related", compact = false }: { context: string; topic?: string; placement?: string; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const c = VCCatalog.mount(ref.current, { endpoint: "/api/n", site: "stotra", placement, context, topic });
    return () => c.destroy();
  }, [context, topic, placement]);
  return <div ref={ref} style={compact ? ({ "--vcc-gap": "0px", "--vcc-gap-b": "20px" } as React.CSSProperties) : undefined} />;
}
