"""The stotra admin, signed into as a person.

Proves the shared password is gone and that only somebody holding the right role gets in.
"""
import os, sys
from playwright.sync_api import sync_playwright

SITE = os.environ.get("STOTRA_BASE", "https://stotra.vastucart.in")
print(f"── {'STAGE' if 'stage' in SITE else 'LIVE'}  site: {SITE}\n")

A = dict(l.strip().split("=", 1) for l in open(os.path.expanduser("~/.config/vastucart/live-accounts.env")) if "=" in l and not l.startswith("#"))

ok = bad = 0
def check(label, cond, detail=""):
    global ok, bad
    if cond:
        ok += 1; print("  PASS ", label)
    else:
        bad += 1; print("  FAIL ", label, detail)

with sync_playwright() as p:
    b = p.chromium.launch()

    print("── Nobody gets in without signing in")
    pg = b.new_page()
    pg.goto(SITE + "/admin", wait_until="load"); pg.wait_for_timeout(1500)
    check("the admin sends a stranger to sign in", "/admin/login" in pg.url, pg.url)
    body = pg.inner_text("body")
    check("there is no password box any more", pg.locator("input[type=password]").count() == 0)
    check("it offers VastuCartOne instead", "VastuCartOne" in body, body[:140])
    api = pg.evaluate("""async (o) => { const r = await fetch(o + '/api/admin/stotras'); return r.status }""", SITE)
    check("and the data behind it is refused", api == 401, f"got {api}")

    print("── The old shared password is gone")
    gone = pg.evaluate("""async (o) => {
      const r = await fetch(o + '/api/admin/auth', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({password:'anything'})})
      return r.status
    }""", SITE)
    check("the password endpoint no longer exists", gone in (401, 404, 405), f"got {gone}")

    print("── An administrator signs in and may edit")
    c = b.new_context(); pg2 = c.new_page()
    pg2.goto(SITE + "/api/auth/login?returnTo=%2Fadmin", wait_until="load")
    pg2.wait_for_selector("input[name=username]", timeout=30000)
    pg2.fill("input[name=username]", A["LIVE_ADMIN_EMAIL"])
    pg2.fill("input[name=password]", A["LIVE_ADMIN_PASSWORD"])
    pg2.click("#kc-login, button[type=submit]")
    pg2.wait_for_url(SITE + "/**", timeout=30000); pg2.wait_for_timeout(2500)
    check("they land in the admin, not back at sign-in", "/admin" in pg2.url and "/admin/login" not in pg2.url, pg2.url)
    api2 = pg2.evaluate("""async (o) => { const r = await fetch(o + '/api/admin/stotras'); return r.status }""", SITE)
    check("and the library opens for them", api2 == 200, f"got {api2}")

    print("── Somebody without the role gets nothing")
    c3 = b.new_context(); pg3 = c3.new_page()
    pg3.goto(SITE + "/api/auth/login?returnTo=%2Fadmin", wait_until="load")
    pg3.wait_for_selector("input[name=username]", timeout=30000)
    pg3.fill("input[name=username]", A["LIVE_CUSTOMER_EMAIL"])
    pg3.fill("input[name=password]", A["LIVE_CUSTOMER_PASSWORD"])
    pg3.click("#kc-login, button[type=submit]")
    pg3.wait_for_url(SITE + "/**", timeout=30000); pg3.wait_for_timeout(2500)
    check("a customer is refused, and told why", "/admin/login" in pg3.url and "no_access" in pg3.url, pg3.url)
    api3 = pg3.evaluate("""async (o) => { const r = await fetch(o + '/api/admin/stotras'); return r.status }""", SITE)
    check("the library stays shut to them", api3 == 401, f"got {api3}")

    print("── The library itself still works for readers")
    pg4 = b.new_page()
    for path in ["/", "/stotra", "/gita"]:
        pg4.goto(SITE + path, wait_until="load")
        check(f"{path} still opens for everyone", pg4.url.startswith(SITE) and "/admin/login" not in pg4.url, pg4.url)
    b.close()

print(f"\n{ok} passed, {bad} failed")
sys.exit(1 if bad else 0)
