/*!
 * vc-catalog: framework-agnostic client that shows catalog items (products and consultations) on any network site.
 *
 * Fetches what a placement should show for this site and page, renders accessible cards, and reports impressions and
 * clicks back so the ads console knows what appeared where. No dependencies, no innerHTML, no cookies, no personal data.
 *
 *   <div id="related"></div>
 *   <script src="/assets/vc-catalog.js" defer></script>
 *   <script>VCCatalog.mount(document.getElementById("related"), { endpoint: "/c", site: "stotra", placement: "tool-result-related", context: "hanuman chalisa" })</script>
 *
 * `endpoint` is a same-origin forwarder on YOUR site (so the browser never needs the ads host or its key):
 *   GET {endpoint}/{site}?...   POST {endpoint}/events
 * Skin with CSS variables on :root or .vcc-root: --vcc-bg --vcc-fg --vcc-muted --vcc-line --vcc-accent --vcc-accent-fg --vcc-radius --vcc-font.
 * Plain script (sets window.VCCatalog) and CommonJS/ES-import compatible.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory()
  else root.VCCatalog = factory()
})(typeof self !== "undefined" ? self : this, function () {
  "use strict"

  var STYLE_ID = "vcc-style"
  var CSS = [
    ".vcc-root{container-type:inline-size;box-sizing:border-box;font-family:var(--vcc-font,inherit);color:var(--vcc-fg,#201817);margin:var(--vcc-gap,24px) 0 var(--vcc-gap-b,var(--vcc-gap,24px))}",
    ".vcc-root *{box-sizing:border-box}",
    ".vcc-h{margin:0 0 12px;font-size:18px;line-height:1.3;font-weight:700;color:var(--vcc-fg,#201817)}",
    ".vcc-list{display:grid;gap:12px;grid-template-columns:repeat(var(--vcc-cols,3),minmax(0,1fr));margin:0;padding:0;list-style:none}",
    "@media (max-width:900px){.vcc-list{grid-template-columns:repeat(min(var(--vcc-cols,3),2),minmax(0,1fr))}}",
    "@media (max-width:520px){.vcc-list{grid-template-columns:1fr}}",
    ".vcc-card{display:flex;flex-direction:column;background:var(--vcc-bg,#faf6ee);border:1px solid var(--vcc-line,#ddd2c2);border-radius:var(--vcc-radius,12px);overflow:hidden;min-width:0}",
    ".vcc-img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;background:#f5f0e7}",
    ".vcc-b{display:flex;flex-direction:column;gap:6px;padding:12px;flex:1}",
    ".vcc-k{font-size:12px;font-weight:600;color:var(--vcc-muted,#66584f);text-transform:none}",
    ".vcc-t{margin:0;font-size:15px;line-height:1.35;font-weight:700;color:var(--vcc-fg,#201817)}",
    ".vcc-d{margin:0;font-size:13px;line-height:1.45;color:var(--vcc-muted,#66584f);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}",
    ".vcc-p{font-size:15px;font-weight:700;color:var(--vcc-fg,#201817)}",
    ".vcc-p s{font-weight:400;font-size:13px;color:var(--vcc-muted,#66584f);margin-left:6px}",
    ".vcc-badge{align-self:flex-start;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:var(--vcc-accent,#432326);color:var(--vcc-accent-fg,#f5f0e7)}",
    ".vcc-go{margin-top:auto;display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 14px;border-radius:calc(var(--vcc-radius,12px) - 4px);background:var(--vcc-accent,#432326);color:var(--vcc-accent-fg,#f5f0e7);font-weight:700;font-size:14px;text-decoration:none;transition:filter .15s}",
    ".vcc-go:hover{filter:brightness(1.25)}",
    ".vcc-go:focus-visible{outline:3px solid #b08d57;outline-offset:2px}",
    ".vcc-list-l .vcc-list,.vcc-wide .vcc-list{grid-template-columns:1fr}",
    ".vcc-list-l .vcc-card{flex-direction:row}.vcc-list-l .vcc-img{width:120px;aspect-ratio:1/1;flex:none}",
    ".vcc-button .vcc-list{grid-template-columns:repeat(auto-fit,minmax(200px,max-content))}",
    ".vcc-button .vcc-card{background:none;border:0}.vcc-button .vcc-img,.vcc-button .vcc-d,.vcc-button .vcc-k{display:none}.vcc-button .vcc-b{padding:0}",
        ".vcc-wide .vcc-card{flex-direction:row;align-items:center;background:var(--vcc-accent,#432326);border-color:var(--vcc-accent,#432326)}",
    ".vcc-wide .vcc-t,.vcc-wide .vcc-p,.vcc-wide .vcc-d,.vcc-wide .vcc-k{color:var(--vcc-accent-fg,#f5f0e7)}",
    ".vcc-wide .vcc-img{width:160px;aspect-ratio:4/3;flex:none}",
    ".vcc-wide .vcc-go{background:#d7bd91;color:#201817}",
    "@container (max-width:340px){.vcc-img{aspect-ratio:16/10}.vcc-d{display:none}.vcc-h{font-size:15px}.vcc-t{font-size:14px}.vcc-b{padding:10px}}",
    "@media (max-width:520px){.vcc-wide .vcc-card,.vcc-list-l .vcc-card{flex-direction:column}.vcc-wide .vcc-img,.vcc-list-l .vcc-img{width:100%;aspect-ratio:4/3}}",
  ].join("\n")

  function injectStyle(doc) {
    if (doc.getElementById(STYLE_ID)) return
    var s = doc.createElement("style")
    s.id = STYLE_ID
    s.textContent = CSS
    ;(doc.head || doc.documentElement).appendChild(s)
  }

  /** Only https links and site-relative paths: nothing else is ever put in an href or src. */
  function safeUrl(v) {
    if (typeof v !== "string") return null
    if (/^https:\/\//i.test(v) || (v.charAt(0) === "/" && v.charAt(1) !== "/")) return v
    return null
  }

  /** Minor units (paise) to a price label. */
  function formatPrice(amount, currency, locale) {
    var major = amount / 100
    try { return new Intl.NumberFormat(locale || "en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: major % 1 ? 2 : 0 }).format(major) }
    catch (e) { return (currency || "") + " " + major }
  }

  var KIND_LABEL = { product: "Product", consultation: "Consultation" }
  var STYLE_CLASS = { cards: "", list: "vcc-list-l", button: "vcc-button", banner: "vcc-wide" }

  function el(doc, tag, cls, text) {
    var n = doc.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  /** Draws items into `container`. Returns the root element. `onClick(item)` runs before the browser follows the link. */
  function render(data, opts) {
    opts = opts || {}
    var doc = opts.document || document
    var container = opts.container
    injectStyle(doc)
    var items = (data && data.items) || []
    var placement = (data && data.placement) || {}
    var styleName = opts.style || placement.style || "cards"
    var rootEl = el(doc, "section", ("vcc-root " + (STYLE_CLASS[styleName] || "")).trim())
    var label = opts.heading != null ? opts.heading : placement.label
    if (label) {
      var h = el(doc, "h2", "vcc-h", label)
      h.id = "vcc-h-" + Math.random().toString(36).slice(2, 8)
      rootEl.setAttribute("aria-labelledby", h.id)
      rootEl.appendChild(h)
    } else rootEl.setAttribute("aria-label", "Related from VastuCart")
    var ul = el(doc, "ul", "vcc-list")
    var cols = Math.floor(Number(opts.columns || placement.columns))
    if (cols >= 1 && cols <= 6) ul.style.setProperty("--vcc-cols", String(cols))
    var cta = opts.ctaText || placement.ctaText || ""
    items.forEach(function (it) {
      var href = safeUrl(it.url)
      if (!href) return
      var li = el(doc, "li", "vcc-card")
      var imgSrc = it.image && safeUrl(it.image.src)
      if (imgSrc) {
        var img = el(doc, "img", "vcc-img")
        img.src = imgSrc
        img.alt = ""
        img.loading = "lazy"
        img.decoding = "async"
        img.referrerPolicy = "no-referrer"
        li.appendChild(img)
      }
      var b = el(doc, "div", "vcc-b")
      if (it.badge) b.appendChild(el(doc, "span", "vcc-badge", it.badge))
      b.appendChild(el(doc, "span", "vcc-k", KIND_LABEL[it.kind] || ""))
      b.appendChild(el(doc, "h3", "vcc-t", it.title))
      if (it.description) b.appendChild(el(doc, "p", "vcc-d", it.description))
      if (it.price) {
        var p = el(doc, "div", "vcc-p", formatPrice(it.price.amount, it.price.currency, opts.locale))
        if (it.price.mrp && it.price.mrp > it.price.amount) {
          var s = el(doc, "s", null, formatPrice(it.price.mrp, it.price.currency, opts.locale))
          p.appendChild(s)
        }
        b.appendChild(p)
      }
      var a = el(doc, "a", "vcc-go", cta || (it.kind === "consultation" ? "Book a consultation" : "View product"))
      a.href = href
      a.rel = "noopener"
      a.setAttribute("aria-label", a.textContent + ": " + it.title)
      a.addEventListener("click", function () { if (opts.onClick) opts.onClick(it) })
      b.appendChild(a)
      li.appendChild(b)
      ul.appendChild(li)
    })
    rootEl.appendChild(ul)
    if (container) { container.textContent = ""; container.appendChild(rootEl) }
    return rootEl
  }

  /**
   * Fetches and shows a placement. Resolves to a controller; if there is nothing to show the container stays empty (so a
   * site never gets a blank box), and any failure leaves the page exactly as it was.
   */
  function mount(container, o) {
    var win = o.window || window
    var doc = o.document || win.document
    var doFetch = o.fetch || win.fetch.bind(win)
    var path = o.path || win.location.pathname
    var language = o.language || (doc.documentElement.lang || "").split("-")[0].toLowerCase() || ""
    var device = o.device || (win.matchMedia && win.matchMedia("(max-width:767px)").matches ? "mobile" : "desktop")
    var destroyed = false
    var siteId = null
    var shown = null
    var sent = false

    function send(events) {
      if (!siteId || !events.length) return
      var body = JSON.stringify({ site_id: siteId, path: path, language: language, device: device, events: events })
      var url = o.endpoint.replace(/\/$/, "") + "/events"
      try {
        if (win.navigator && win.navigator.sendBeacon && win.navigator.sendBeacon(url, new win.Blob([body], { type: "application/json" }))) return
      } catch (e) { /* fall through */ }
      try { doFetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: body, keepalive: true }).catch(function () {}) } catch (e) { /* reporting never breaks a page */ }
    }
    function impressions(data) {
      if (sent) return
      sent = true
      var pid = (data.placement && data.placement.id) || ""
      var evs = data.items.map(function (it) { return { item_id: it.id, placement_id: pid, event_type: "impression" } })
      send(evs)
      if (o.onEvent) data.items.forEach(function (it) { o.onEvent("impression", it) })
    }

    var q = []
    function add(k, v) { if (v != null && v !== "") q.push(encodeURIComponent(k) + "=" + encodeURIComponent(v)) }
    add("placement", o.placement); add("kinds", Array.isArray(o.kinds) ? o.kinds.join(",") : o.kinds); add("context", o.context); add("topic", o.topic)
    add("limit", o.limit); add("exclude", Array.isArray(o.exclude) ? o.exclude.join(",") : o.exclude); add("path", path)
    var url = o.endpoint.replace(/\/$/, "") + "/" + encodeURIComponent(o.site) + (q.length ? "?" + q.join("&") : "")

    var ready = doFetch(url, { headers: { accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error("bad status"); return r.json() })
      .then(function (data) {
        if (destroyed || !data || !Array.isArray(data.items) || data.items.length === 0) return
        siteId = data.site_id
        var pid = (data.placement && data.placement.id) || ""
        shown = render(data, {
          container: container, document: doc, style: o.style, columns: o.columns, heading: o.heading, ctaText: o.ctaText, locale: o.locale,
          onClick: function (it) { send([{ item_id: it.id, placement_id: pid, event_type: "click" }]); if (o.onEvent) o.onEvent("click", it) },
        })
        // An impression counts when at least half of the strip is actually on screen; no observer means it was drawn, so count it.
        if (win.IntersectionObserver) {
          var io = new win.IntersectionObserver(function (entries) {
            if (entries.some(function (e) { return e.isIntersecting })) { io.disconnect(); impressions(data) }
          }, { threshold: 0.5 })
          io.observe(shown)
        } else impressions(data)
      })
      .catch(function () { /* the page works the same without the strip */ })

    return { ready: function () { return ready }, destroy: function () { destroyed = true; if (shown && shown.parentNode) shown.parentNode.removeChild(shown) } }
  }

  return { mount: mount, render: render, safeUrl: safeUrl, formatPrice: formatPrice, version: "1.0.0" }
})
