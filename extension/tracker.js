// Background price tracking: while the browser is in use, re-read the price of watched and recently viewed items from each store's own structured data, so history grows and alerts fire⁠​‌‌‌​‌‌​​‌‌​‌​​‌​‌‌‌​​‌‌​‌‌​‌​​​​‌‌‌​‌‌‌​‌‌​​​​‌​‌‌​‌​‌​​‌‌​​‌​‌​‌‌​​‌​‌​‌‌‌​‌​​​​‌‌‌​‌​​‌‌​​‌‌​​​‌‌​‌​​​​‌‌​​‌​​​‌‌​‌‌​​‌‌​​‌‌​​​‌‌​‌​​​​‌‌​​​​​​‌‌​‌‌​⁡
// without a visit. Pure parsers (trkParse*) + fetch (trkFetch) + scheduler (trkRun). Design: docs/internal/specs/2026-10-17-reliability-program-design.md.
// Safety: URLs are built from stored ids on an allowlisted host; a body is only a price if the product id appears in it and the number is plausible
// (captcha pages answer HTTP 200); a big jump or a crossing of the alert target must be seen twice before it is recorded.
const TRK = { BATCH: 40, GAP_MS: 3000, SESSION_MS: 4 * 60e3, RETRY_MS: 6 * 3600e3, EVERY_MS: 72 * 3600e3, JITTER_MS: 12 * 3600e3, PENDING_MS: 20 * 60e3, RECENT_DAYS: 30, HOLD_TTL: 2 * 3600e3, LEASE_MS: 4 * 60e3, DAY_CAP: 30, TOTAL_CAP: 80, FAILS: 3, PAUSE_MS: 6 * 3600e3, BLOCK_MS: [24 * 3600e3, 72 * 3600e3, 7 * 864e5], JUMP: 0.4, MAX_BYTES: 3e6, TIMEOUT: 10000 };
// About every 3 days, fixed per product (72 h ± 12 h) so one day's browsing does not all come due at once.
const trkEvery = key => { let h = 0; for (const ch of String(key)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return TRK.EVERY_MS - TRK.JITTER_MS + (h % (2 * TRK.JITTER_MS + 1)); };
const TRK_STORES = { "amazon.in": { name: "Amazon", host: "amazon.in" }, "flipkart.com": { name: "Flipkart", host: "flipkart.com" }, "myntra.com": { name: "Myntra", host: "myntra.com" }, "reliancedigital.in": { name: "Reliance Digital", host: "reliancedigital.in" }, "tatacliq.com": { name: "Tata CLiQ", host: "tatacliq.com" } };
const trkNum = v => { const n = typeof v === "number" ? v : parseFloat(String(v == null ? "" : v).replace(/[^\d.]/g, "")); return isFinite(n) && n >= 1 && n < 1e7 ? n : null; };
const trkDomain = key => { const d = String(key || "").split(":")[0]; return TRK_STORES[d] ? d : null; };
const trkId = key => String(key || "").slice(String(key || "").indexOf(":") + 1);
const trkCaptcha = h => /enter the characters you see|api-services-support@amazon|to discuss automated access|robot check|access denied|are you a human/i.test(String(h).slice(0, 6000));

// ---- parsers: each returns {ok, price, mrp, unavailable, reason}
function trkParseAmazon(html, asin) {
  const h = String(html || ""); if (!h) return { ok: false, reason: "empty" };
  if (trkCaptcha(h)) return { ok: false, reason: "captcha" };
  if (!h.includes(asin)) return { ok: false, reason: "wrong-page" }; // positive proof the body is about this product
  const i = h.indexOf('id="aod-pinned-offer"');
  if (i < 0) return /currently unavailable/i.test(h) ? { ok: true, unavailable: true } : { ok: true, neutral: "no-offer" }; // nothing to buy here (not a fetch failure)
  const seg = h.slice(i, i + 50000), end = seg.search(/id="aod-offer-list"|id="aod-offer"/), pin = end > 0 ? seg.slice(0, end) : seg;
  const head = (pin.match(/id="aod-offer-heading"[\s\S]*?a-text-bold">\s*([^<]+?)\s*</) || [])[1];
  if (head && !/^new/i.test(head)) return { ok: true, neutral: "not-new" };
  const m = pin.match(/apex-pricetopay-accessibility-label">\s*₹\s?([\d,]+(?:\.\d+)?)/) || pin.match(/class="a-offscreen">\s*₹\s?([\d,]+(?:\.\d+)?)</) || pin.match(/a-price-whole">([\d,]+)/), price = m ? trkNum(m[1]) : null;
  if (!price) return /currently unavailable/i.test(pin) ? { ok: true, unavailable: true } : { ok: false, reason: "no-price" };
  const mr = pin.match(/M\.R\.P\.?:?\s*₹\s?([\d,]+(?:\.\d+)?)/), mrp = mr ? trkNum(mr[1]) : null;
  return { ok: true, price, mrp: mrp && mrp > price ? mrp : null };
}
function trkParseFlipkart(html, pid) {
  const h = String(html || ""); if (!h) return { ok: false, reason: "empty" };
  if (trkCaptcha(h)) return { ok: false, reason: "captcha" };
  const st = typeof cmpStateJson === "function" ? cmpStateJson(h) : null; if (!st) return { ok: false, reason: "no-state" };
  const pc = st.multiWidgetState && st.multiWidgetState.pageDataResponse && st.multiWidgetState.pageDataResponse.pageContext;
  if (!pc || pc.productId !== pid) return { ok: false, reason: "wrong-page" };
  const ppd = pc.fdpEventTracking && pc.fdpEventTracking.events && pc.fdpEventTracking.events.psi && pc.fdpEventTracking.events.psi.ppd;
  let price = ppd && trkNum(ppd.finalPrice), mrp = ppd && trkNum(ppd.mrp);
  if (!price) { const sch = ((st.multiWidgetState.pageDataResponse.seoData || {}).schema || []).find(x => x && x.offers && x.offers.price); const o = sch && sch.offers; if (o && (!o.priceCurrency || o.priceCurrency === "INR")) price = trkNum(o.price); }
  if (!price) return { ok: true, unavailable: true };
  return { ok: true, price, mrp: mrp && mrp > price ? mrp : null };
}
function trkParseMyntra(html, id) {
  const h = String(html || ""); if (!h) return { ok: false, reason: "empty" };
  if (trkCaptcha(h)) return { ok: false, reason: "captcha" };
  const st = typeof cmpStateJson === "function" ? cmpStateJson(h, "__myx") : null, pd = st && st.pdpData; if (!pd) return { ok: false, reason: "no-state" };
  if (String(pd.id) !== String(id)) return { ok: false, reason: "wrong-page" };
  const live = (pd.sizes || []).filter(z => z && z.available), prices = [];
  for (const z of live) for (const d of z.sizeSellerData || []) if (d && d.availableCount > 0 && trkNum(d.discountedPrice)) prices.push(trkNum(d.discountedPrice));
  const price = prices.length ? Math.min(...prices) : null, base = pd.price && trkNum(pd.price.discounted);
  if (!live.length) return { ok: true, unavailable: true };
  const p = price || base; if (!p) return { ok: false, reason: "no-price" };
  const mrp = trkNum(pd.mrp);
  return { ok: true, price: p, mrp: mrp && mrp > p ? mrp : null };
}

function trkParseReliance(html, id) { // Fynd storefront state: productDetailsPage.product.uid is the id in the URL; product_meta.price.effective is what you pay
  const h = String(html || ""); if (!h) return { ok: false, reason: "empty" };
  if (trkCaptcha(h)) return { ok: false, reason: "captcha" };
  const st = typeof cmpStateJson === "function" ? cmpStateJson(h) : null, pd = st && st.productDetailsPage; if (!pd || !pd.product) return { ok: false, reason: "no-state" };
  if (String(pd.product.uid) !== String(id)) return { ok: false, reason: "wrong-page" };
  const m = pd.product_meta || {}, pr = m.price || {}, price = pr.effective && trkNum(pr.effective.min), mrp = pr.marked && trkNum(pr.marked.min);
  if (m.sellable === false) return { ok: true, unavailable: true };
  if (!price) return { ok: false, reason: "no-price" };
  return { ok: true, price, mrp: mrp && mrp > price ? mrp : null };
}

function trkParseTataCliq(text, id) { // Tata CLiQ's own product-data call (the one its web page makes): winningSellerPrice is what you pay, mrpPrice the MRP; the listing id must be the one we asked for
  const t = String(text || ""); if (!t) return { ok: false, reason: "empty" };
  let j; try { j = JSON.parse(t); } catch { return trkCaptcha(t) ? { ok: false, reason: "captcha" } : { ok: false, reason: "no-state" }; }
  if (!j || j.status !== "SUCCESS" || !j.productListingId) return { ok: false, reason: "no-state" };
  if (String(j.productListingId).toLowerCase() !== String(id).toLowerCase()) return { ok: false, reason: "wrong-page" };
  if (j.allOOStock === true || String(j.winningSellerAvailableStock) === "0") return { ok: true, unavailable: true };
  const price = j.winningSellerPrice && trkNum(j.winningSellerPrice.doubleValue), mrp = j.mrpPrice && trkNum(j.mrpPrice.doubleValue); if (!price) return { ok: false, reason: "no-price" };
  return { ok: true, price, mrp: mrp && mrp > price ? mrp : null };
}

async function trkReadCapped(r) { // stop reading at the cap even when the response is chunked (no content-length)
  if (r.body && typeof r.body.getReader === "function") { const rd = r.body.getReader(), dec = new TextDecoder(); let out = "", n = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; out += dec.decode(value, { stream: true }); if (n >= TRK.MAX_BYTES) { try { await rd.cancel(); } catch {} break; } } return out; }
  return (await r.text()).slice(0, TRK.MAX_BYTES);
}
// ---- fetch: URL built from ids on an allowlisted host; redirects must stay on the host; the body is checked by the parser
async function trkFetch(key, it, doFetch = fetch) {
  const dom = trkDomain(key), id = trkId(key); if (!dom) return { ok: false, reason: "unsupported" }; if (!/^[A-Za-z0-9]{1,40}$/.test(id)) return { ok: false, reason: "bad-id" };
  let url;
  if (dom === "amazon.in") { if (!/^[A-Z0-9]{10}$/.test(id)) return { ok: false, reason: "bad-id" }; url = `https://www.amazon.in/gp/product/ajax/aodAjaxMain/ref=dp_aod_ALL_mbc?asin=${id}&pc=dp&experienceId=aodAjaxMain`; }
  else if (dom === "tatacliq.com") { if (!/^mp\d{6,20}$/i.test(id)) return { ok: false, reason: "bad-id" }; url = `https://www.tatacliq.com/marketplacewebservices/v2/mpl/products/productDetails/${id}?isPwa=true&isMDE=true&isDynamicVar=true`; }
  else { try { const u = new URL(it && it.url); if (u.protocol !== "https:" || !(u.hostname === dom || u.hostname.endsWith("." + dom))) return { ok: false, reason: "bad-url" }; url = u.origin + u.pathname + (dom === "flipkart.com" ? "?pid=" + encodeURIComponent(id) : ""); } catch { return { ok: false, reason: "bad-url" }; } }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TRK.TIMEOUT);
  try {
    const r = await doFetch(url, { credentials: dom === "tatacliq.com" ? "omit" : "include", signal: ctl.signal, redirect: "follow", headers: dom === "amazon.in" ? { "x-requested-with": "XMLHttpRequest" } : dom === "tatacliq.com" ? { accept: "application/json" } : {} });
    if (r.url && !new RegExp("^https://([a-z0-9-]+\\.)*" + dom.replace(".", "\\.") + "/").test(r.url)) return { ok: false, reason: "redirect" };
    if (r.status === 403 || r.status === 429 || r.status === 503) return { ok: false, reason: "blocked-" + r.status };
    if (!r.ok) return { ok: false, reason: "http-" + r.status };
    if (+(r.headers && r.headers.get && r.headers.get("content-length") || 0) > TRK.MAX_BYTES) return { ok: false, reason: "too-large" };
    const body = await trkReadCapped(r);
    return dom === "amazon.in" ? trkParseAmazon(body, id) : dom === "flipkart.com" ? trkParseFlipkart(body, id) : dom === "reliancedigital.in" ? trkParseReliance(body, id) : dom === "tatacliq.com" ? trkParseTataCliq(body, id) : trkParseMyntra(body, id);
  } catch (e) { return { ok: false, reason: e && e.name === "AbortError" ? "timeout" : "network" }; } finally { clearTimeout(t); }
}

// ---- applying a reading (inside the state lock; one item; no network here)
// -> "recorded" | "unchanged" | "held" | "skipped"
async function trkApply(key, res, now = Date.now()) {
  const items = await get(), it = items[key]; if (!it) return "skipped";
  if (!res.ok || res.unavailable || res.neutral) { it.checked = now; delete it.failN; delete it.tried; delete it.pending; delete it.suspect; await put(items); return "skipped"; } // nothing to confirm any more: a held price is dropped with it
  const price = res.price, last = it.hist.length ? it.hist[it.hist.length - 1][1] : null, near = (a, b2) => Math.abs(a - b2) / b2 <= 0.02, fresh = h => h && now - h.at < TRK.HOLD_TTL;
  let confirmed = false;
  if (last && Math.abs(price - last) / last > TRK.JUMP) { // a huge move may be a captcha/variant/pincode artefact: needs a second matching read within the hold window
    if (fresh(it.suspect) && near(price, it.suspect.price)) { delete it.suspect; confirmed = true; } else { it.suspect = { price, at: now }; it.checked = now; await put(items); return "held"; }
  } else delete it.suspect;
  const tg = alertDecision(it, price).target; // the alert price: the target, or for a heart without one the default (analysis.js)
  if (tg > 0 && price <= tg && (last == null || last > tg)) { // crossing the alert line (or a first-ever read below it): confirm before recording and alerting
    if (confirmed || (fresh(it.pending) && near(price, it.pending.price))) delete it.pending; else { it.pending = { price, at: now }; it.checked = now; await put(items); return "held"; }
  } else delete it.pending;
  delete it.failN; delete it.tried;
  // An unchanged price is a point too: a verdict needs several checks over several days (one point per check, about 120 a year per product).
  await record({ key, site: it.site, url: it.url, price, mrp: res.mrp || undefined, src: "bg", checked: now, clear: ["suspect", "pending", "failN", "tried"] }); // checked + cleared holds are written in the same put as the point
  return last === price ? "unchanged" : "recorded";
}

// ---- scheduler: a few items per run, persisted cursor, per-domain caps and backoff, health counters
const trkDay = now => new Date(now).toISOString().slice(0, 10);
let trkRunning = false;
// opts: gap = pause between requests; keepGoing = stop as soon as it answers false (you left the browser); force = "Check now" ignores the 3-day wait (never the caps or a store pause).
async function trkRun(now = Date.now(), doFetch = fetch, opts = {}) {
  if (trkRunning) return { checked: 0, recorded: 0, held: 0, failed: 0, skipped: 0, busy: true };
  const lease = (await chrome.storage.local.get("trkLease")).trkLease || 0; if (now - lease < TRK.LEASE_MS && now >= lease) return { checked: 0, recorded: 0, held: 0, failed: 0, skipped: 0, busy: true }; // another worker/tab run is in progress
  trkRunning = true; await chrome.storage.local.set({ trkLease: now });
  try { return await trkRunInner(now, doFetch, opts); } finally { trkRunning = false; await chrome.storage.local.remove("trkLease"); }
}
async function trkRunInner(now, doFetch, { gap = 0, keepGoing = null, force = false, max = TRK.BATCH } = {}) {
  const st = (await chrome.storage.local.get("trk")).trk || {}, T = { day: st.day || "", counts: st.counts || {}, fails: st.fails || {}, strikes: st.strikes || {}, pause: st.pause || {}, health: st.health || {} };
  if (T.day !== trkDay(now)) { T.day = trkDay(now); T.counts = {}; }
  const save = () => chrome.storage.local.set({ trk: T }), items = await get(), out = { checked: 0, recorded: 0, held: 0, failed: 0, skipped: 0 };
  // watched items + everything viewed in the last 30 days; a visit counts as a check
  const held = k => !!(items[k].pending || items[k].suspect), // a price waiting for its second read is retried in 20 minutes even if the first read is old by now
     watched = k => !!(items[k].target || items[k].wish), lastAt = k => Math.max(items[k].checked || 0, items[k].seenAt || 0);
  const due = Object.keys(items).filter(k => trkDomain(k) && (watched(k) || (items[k].seenAt && now - items[k].seenAt < TRK.RECENT_DAYS * 864e5)))
    .filter(k => { const it = items[k];
      if (it.failN && now - (it.tried || 0) < Math.min(TRK.EVERY_MS, TRK.RETRY_MS * 2 ** (it.failN - 1))) return false; // a failed read is retried after 6 h, 12 h, 24 h…
      if (held(k)) return now - (it.checked || 0) >= TRK.PENDING_MS;
      return force || !!it.failN || now - lastAt(k) >= trkEvery(k); })
    .sort((a, b2) => held(b2) - held(a) || watched(b2) - watched(a) || lastAt(a) - lastAt(b2)); // a price waiting for its second read first, then the watchlist, then the longest unchecked
  const started = Date.now(); for (const h of Object.values(T.health)) h.starved = 0; // "skipped" counts this run, not every run since install
  for (const key of due) {
    if (out.checked >= max || Date.now() - started > TRK.SESSION_MS) break;
    const dom = trkDomain(key), H = T.health[dom] ||= { ok: 0, fail: 0, held: 0, unavailable: 0, starved: 0, errors: 0, last: 0, reasons: {} };
    if ((T.pause[dom] || 0) > now) { out.skipped++; continue; } // skipped products cost no waiting
    if ((T.counts[dom] || 0) >= TRK.DAY_CAP || Object.values(T.counts).reduce((n, v) => n + v, 0) >= TRK.TOTAL_CAP) { out.skipped++; H.starved++; continue; }
    if (out.checked && gap) await new Promise(r => setTimeout(r, gap));
    if (keepGoing && out.checked && !(await keepGoing())) break;
    if (gap) await chrome.storage.local.set({ trkLease: now + (Date.now() - started) }); // a long session keeps its lease
    T.counts[dom] = (T.counts[dom] || 0) + 1; out.checked++;
    const res = await trkFetch(key, items[key], doFetch); H.last = now;
    if (!res.ok) { // this item backs off by itself; only repeated failures across items pause the whole store
      H.fail++; H.reasons[res.reason] = (H.reasons[res.reason] || 0) + 1; out.failed++; if (/^(blocked|captcha)/.test(res.reason)) { const n = T.strikes[dom] || 0; T.pause[dom] = now + TRK.BLOCK_MS[Math.min(n, TRK.BLOCK_MS.length - 1)]; T.strikes[dom] = n + 1; T.fails[dom] = 0; } // the store said no: leave it alone, longer each time
      else if ((T.fails[dom] = (T.fails[dom] || 0) + 1) >= TRK.FAILS) { T.pause[dom] = now + TRK.PAUSE_MS; T.fails[dom] = 0; }
      await withLock(async () => { const its = await get(); if (its[key]) { its[key].tried = now; its[key].failN = (its[key].failN || 0) + 1; await put(its); } /* "checked" stays the last successful read */ }).catch(() => { H.errors++; }); await save(); continue; }
    T.fails[dom] = 0; T.strikes[dom] = 0; if (res.unavailable) H.unavailable++; else if (res.neutral) H.reasons[res.neutral] = (H.reasons[res.neutral] || 0) + 1; else H.ok++;
    let r; try { r = await withLock(() => trkApply(key, res, now)); } catch { r = "error"; H.errors++; H.ok = Math.max(0, H.ok - 1); }
    if (r === "recorded") out.recorded++; else if (r === "held") { out.held++; H.held++; }
    await save();
  }
  await save(); return out;
}
if (typeof module !== "undefined") module.exports = { trkEvery, trkParseAmazon, trkParseFlipkart, trkParseMyntra, trkParseReliance, trkParseTataCliq, trkFetch, TRK };
