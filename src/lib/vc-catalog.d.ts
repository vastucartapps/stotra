export type CatalogKind = "product" | "consultation"
export type CatalogItem = {
  id: string; kind: CatalogKind; title: string; description: string; url: string
  image: { src: string; alt: string } | null
  price: { amount: number; mrp: number | null; currency: string } | null
  badge: string; category: string; inStock: boolean
}
export type CatalogResponse = { site_id: string | null; placement: { id: string; slug: string; label: string; style: "cards" | "list" | "button" | "banner"; ctaText: string; columns: number; rows: number } | null; items: CatalogItem[] }
export type MountOptions = {
  endpoint: string; site: string; placement?: string; kinds?: CatalogKind[] | string; context?: string; topic?: string; columns?: number; limit?: number; exclude?: string[] | string
  style?: "cards" | "list" | "button" | "banner"; heading?: string; ctaText?: string; locale?: string; path?: string; language?: string; device?: "desktop" | "mobile"
  onEvent?: (type: "impression" | "click", item: CatalogItem) => void; window?: Window; document?: Document; fetch?: typeof fetch
}
declare const VCCatalog: {
  mount(container: HTMLElement, o: MountOptions): { ready(): Promise<void>; destroy(): void }
  render(data: Partial<CatalogResponse>, o?: { container?: HTMLElement; document?: Document; style?: string; columns?: number; heading?: string; ctaText?: string; locale?: string; onClick?: (i: CatalogItem) => void }): HTMLElement
  safeUrl(v: unknown): string | null
  formatPrice(amount: number, currency: string, locale?: string): string
  version: string
}
export default VCCatalog
