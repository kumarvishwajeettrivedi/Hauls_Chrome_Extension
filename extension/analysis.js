// Decision engine (pure). Language rules from the HAULS plan: observed-data framing, never "fake", always show sample size.⁠​‌‌‌​‌‌​​‌‌​‌​​‌​‌‌‌​​‌‌​‌‌​‌​​​​‌‌‌​‌‌‌​‌‌​​​​‌​‌‌​‌​‌​​‌‌​​‌​‌​‌‌​​‌​‌​‌‌‌​‌​​​​‌‌‌​‌​​​‌‌‌​​‌​​‌‌​‌‌​​​‌‌​‌​‌​​‌‌​‌​‌​‌‌​​‌​​​​‌‌‌​​‌​​‌‌​​‌‌​​‌‌​​‌​⁡
const DAY = 864e5;
const inr = n => "₹" + Math.round(n).toLocaleString("en-IN");

// Time-weighted average so frequent visits don't over-weight a price (prices hold until the next observation).
function windowStats(hist, now = Date.now(), days = 90) {
  const from = now - days * DAY, pts = hist.filter(h => h[0] >= from);
  if (!pts.length) return null;
  let sum = 0, span = 0;
  pts.forEach((h, i) => { const end = i + 1 < pts.length ? pts[i + 1][0] : now, w = Math.max(end - h[0], 1); sum += h[1] * w; span += w; });
  const ps = pts.map(h => h[1]);
  return { avg: sum / span, min: Math.min(...ps), max: Math.max(...ps), minAt: pts[ps.indexOf(Math.min(...ps))][0], n: pts.length, days: Math.max(1, Math.round((now - pts[0][0]) / DAY)) };
}

function coverage(w) { // how much history backs a claim
  if (!w || w.n < 3 || w.days < 7) return "insufficient";
  return w.days >= 45 && w.n >= 8 ? "high" : "medium";
}

// THE usual price: one definition for the verdict, score, rows, reasons, insight and tag. Time-weighted median where there is enough data (8+ prices over 14+ days), else the 90-day time-weighted average.
// The price already in force when the 90-day window opened counts (a long-held older price is part of the window). null until our own history is enough.
function usualPrice(hist, now = Date.now()) {
  const from = now - 90 * DAY, inside = hist.filter(h => h[0] >= from), before = hist.filter(h => h[0] < from).pop(), w = windowStats(inside, now);
  if (coverage(w) === "insufficient") return null;
  const seen = before ? [before, ...inside] : inside, series = before ? [[from, before[1]], ...inside] : inside, ps = series.map(h => h[1]), min = Math.min(...ps), median = w.n >= 8 && w.days >= 14;
  return { price: Math.round(median ? twMedian(series, from, now) : windowStats(series, now).avg), median, n: w.n, days: w.days, min, max: Math.max(...ps), minAt: seen[ps.indexOf(min)][0], series };
}
const vsUsual = (price, usual) => Math.round((price - usual) / usual * 100) || 0; // percent above (+) or below (-); never -0

function dealStrength(hist, price, mrp, now = Date.now()) {
  const w = windowStats(hist, now), u = usualPrice(hist, now), cov = coverage(w);
  if (!u) return { badge: "unknown", label: "Not enough history yet", coverage: cov, w, u };
  const adv = mrp && mrp > price ? (mrp - price) / mrp : 0, vsAvg = (price - u.price) / u.price; // vsAvg: against the usual price
  let badge = "normal";
  if (vsAvg <= -0.1) badge = "strong";
  else if (Math.round(vsAvg * 100) >= 5) badge = "higher"; // the same rounded figure the banner shows
  else if (adv >= 0.25 && vsAvg > -0.03) badge = "weak";
  const label = { strong: "Strong deal", normal: "Normal price", weak: "Weak discount", higher: "Higher than recent norm" }[badge];
  return { badge, label, coverage: cov, vsAvg, adv, w, u };
}

// How soon the shopper needs it moves only the middle band: a fair price is fine in 2-3 days, but not worth buying if a month can be waited.
const HORIZONS = [["3d", "2-3 days"], ["1w", "1 week"], ["1m", "1 month"]];
// Share of the tracked time (time-weighted, up to 90 days) when this product cost clearly less than it does now.
const cheaperShare = (series, price, now) => { let tot = 0, ch = 0; series.forEach((h, i) => { const d = (i + 1 < series.length ? series[i + 1][0] : now) - h[0]; tot += d; if (h[1] < price * 0.99) ch += d; }); return tot ? { pct: Math.round(ch / tot * 100), days: Math.round((now - series[0][0]) / DAY) } : null; };
const VERDICT_TITLES = { buy: "Good time to buy", okay: "Fair price", wait: "Wait if you can" };
// Verdict and score together, so they can never contradict each other; then the horizon. The horizon changes the advice, not just the label: 2-3 days cannot wait for a sale, a month can. "1 week" is the base verdict.
function buyWait(hist, price, mrp, now = Date.now(), ref = null, horizon = "1w") {
  let r = buyWait0(hist, price, mrp, now, ref), scan = dealScan(hist, price, mrp, now, ref);
  const u = r.deal.u, low = u ? u.min : r.source === "amazon" ? ref.low : null, alertTo = low ? Math.round(low * 1.03) : null; // alertAt: a price just above the low worth an alert, on every verdict except Buy (the nudge under the verdict card uses it)
  const done = x => ({ ...x, scan, alertAt: x.verdict !== "buy" && alertTo && alertTo < price ? alertTo : null });
  if (r.verdict === "unknown") return done(r);
  if (r.verdict === "flat") { scan = { score: null, label: "No price change", tone: "unknown", headline: r.title, rows: [], source: scan.source, coverage: scan.coverage }; return done(r); }
  const canBuy = scan.score >= 50 && !scan.noBuy;
  if (r.verdict === "buy" && !canBuy) r = { ...r, verdict: "okay", title: VERDICT_TITLES.okay, short: "Fair price right now." };
  if (r.verdict !== "buy" && scan.score > 74) scan = { ...scan, ...scoreGrade(74), rows: scaleRows(scan.rows, 74) }; // "Real Deal" only ever sits beside "Buy"
  if (horizon === "1w") return done(r);
  const hz = HORIZONS.find(h => h[0] === horizon)[1], near = !!low && price <= low * 1.02, below = !!u && vsUsual(price, u.price) <= -5;
  let v = r.verdict, short = r.short;
  if (horizon === "3d") { if (v === "okay" && canBuy) { v = "buy"; short = "Fair. Fine if you need it now."; } else if (v === "wait" && !scan.pump) short = "Pricey. Buy only if you need it now."; }
  else if (v === "okay") { if (near) short = "Near its low. Waiting may not help."; else if (below) short = "Good price. It may dip further."; else { v = "wait"; short = "Fair. Waiting may save more."; } }
  else if (v === "buy") { if (near) short = "Near its low. Waiting may not help."; else if (scan.score > 74) short = "Great price. It may dip further."; else { v = "okay"; short = "Good price. Waiting may save more."; } }
  else if (!scan.pump) short = "Pricey. Wait for a sale.";
  const cs = u && cheaperShare(u.series, price, now);
  return done({ ...r, verdict: v, title: VERDICT_TITLES[v], short, reasons: [`You need it in ${hz}.`, ...(cs ? [cs.pct === 0 ? `Not cheaper at any point in the last ${cs.days} days.` : `It was cheaper ${cs.pct}% of the time in the last ${cs.days} days.`] : []), ...r.reasons] });
}
// The price-only verdict, before the score and the horizon.
function buyWait0(hist, price, mrp, now = Date.now(), ref = null) {
  const d = dealStrength(hist, price, mrp, now), w = d.w, u = d.u;
  const flat = (reason, extra) => ({ verdict: "flat", title: "Price hasn't moved", short: "No change, so no deal to judge.", reasons: [reason], deal: d, ...extra });
  if (!u && refUsable(ref, price, now)) { // too little own history: say what Amazon's own range says, and say that it is Amazon's range
    if (ref.low === price && ref.high === price) return flat(`Amazon's page shows only ${inr(price)} over ${ref.days} days.`, { source: "amazon" });
    const spread = Math.max(ref.high - ref.low, 1), pos = (price - ref.low) / spread, verdict = price <= ref.low * 1.01 ? "buy" : pos >= 0.8 ? "wait" : "okay", k = ref.days + "-day";
    return { verdict, source: "amazon", title: VERDICT_TITLES[verdict], short: { buy: `At Amazon's ${k} low.`, wait: `Near Amazon's ${k} high.`, okay: `Inside Amazon's ${k} range.` }[verdict],
      reasons: [`Amazon's page shows ${inr(ref.low)} to ${inr(ref.high)} over ${ref.days} days. Today ${inr(price)}.`, "Based on Amazon's range, not on HAULS's own history yet."], deal: d };
  }
  if (!u) return { verdict: "unknown", title: "Too early to call", short: "Needs a few more days of prices.", reasons: [`${w ? w.n : 0} price check${w && w.n === 1 ? "" : "s"} so far. A verdict needs at least 3 checks over 7 days.`], deal: d };
  if (u.series.every(h => h[1] === price)) return flat(`${inr(price)} at every check over ${u.days} days.`);
  const vs = vsUsual(price, u.price), reasons = [];
  reasons.push(vs ? `${inr(price)} is ${Math.abs(vs)}% ${vs > 0 ? "above" : "below"} its usual ${inr(u.price)}.` : `${inr(price)} matches its usual ${inr(u.price)}.`);
  reasons.push(`Lowest seen: ${inr(u.min)} on ${new Date(u.minAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}.`);
  const near = price <= u.min * 1.02;
  const pump = pumpCheck(hist, price, now); if (pump) reasons.unshift(`The price was lifted to ${inr(pump.peak)} recently and then brought back to about its older level, so this drop is less of a bargain than it looks.`);
  const buy = !pump && (d.badge === "strong" || (near && u.max >= price * 1.01)); // "at its lowest" means nothing unless it has cost more
  const verdict = buy ? "buy" : pump || d.badge === "higher" || (price > u.min * 1.08 && vs > -5) ? "wait" : "okay"; // never "wait" on a price clearly below its usual
  if (d.adv >= 0.25 && d.badge === "weak") reasons.push(`The advertised ${Math.round(d.adv * 100)}% off is measured against the listed MRP, not recent prices.`);
  if (verdict === "wait" && price - u.min >= 1) reasons.push(`It was ${inr(price - u.min)} cheaper at its lowest.`);
  reasons.push(`Based on ${u.n} prices over ${u.days} days. Not checked with the seller.`);
  return { verdict, title: VERDICT_TITLES[verdict], short: { buy: near ? "Near its lowest. Grab it." : "Well below usual. Grab it.", wait: pump ? "Price was pumped before this drop." : d.badge === "higher" ? "Above its usual. Hold off." : "Well above its lowest. Hold off.", okay: price > u.min * 1.08 ? "Below its usual, but it has been lower." : "Fair price right now." }[verdict], reasons, deal: d };
}

// Amazon's own price-history answer, as the user sees it: "Over the past 30 days, the price of X has ranged from ₹499 to ₹579. The current price is ₹499, the lowest in the past 30 days."
// Text only; we never call Amazon's endpoint. Returns {days, low, high, now} or null.
function parseAmazonHistoryText(text) {
  const t = String(text || "").replace(/\s+/g, " ").slice(0, 2000);
  const m = t.match(/(?:over|in|during) the (?:past|last) (\d+|year|month)\s*(days?|months?|years?)?,?\s*the price of (.{3,200}?) has ranged from ₹\s?([\d,]+(?:\.\d+)?) to ₹\s?([\d,]+(?:\.\d+)?)/i);
  if (!m) return null;
  const n = /^\d+$/.test(m[1]) ? +m[1] : 1, unit = (m[2] || m[1]).toLowerCase(), days = n * (unit.startsWith("year") ? 365 : unit.startsWith("month") ? 30 : 1);
  const low = parseFloat(m[4].replace(/,/g, "")), high = parseFloat(m[5].replace(/,/g, "")), cur = t.match(/current price is ₹\s?([\d,]+(?:\.\d+)?)/i), now = cur ? parseFloat(cur[1].replace(/,/g, "")) : null;
  if (!(days >= 7 && days <= 400) || !(low > 0) || !(high >= low) || high > low * 20) return null;
  return { days, low, high, now, title: m[3].trim() };
}
// Provenance: the sentence must be about THIS product (title words overlap), quote the same current price the page shows, and not sit inside user-written areas.
const HISTORY_UNTRUSTED = '[data-hook="review"], [data-hook="review-collection-footer"], #reviewsMedley, #cr-medley, #customer_review_foreign, #aplus, #productDescription, #feature-bullets, #ask-btf-container, #ask_lazy_load_div, .askTeaserQuestions, #important-information, [id^="question"], [id^="answer"]';
function historyTextTrusted(parsed, product) {
  if (!parsed || !product || !(parsed.now > 0) || Math.abs(parsed.now - product.price) > 1) return false;
  const w = s => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(x => x.length > 2), a = w(parsed.title).slice(0, 8), b = new Set(w(product.title));
  return a.length >= 2 && a.filter(x => b.has(x)).length >= Math.ceil(a.length / 2);
}
// A reference is only trusted when it agrees with the price on the page (within 40% either side) and is under two weeks old.
const refUsable = (ref, price, now = Date.now()) => !!(ref && ref.low > 0 && ref.high >= ref.low && now - ref.at < 14 * DAY && price >= ref.low * 0.6 && price <= ref.high * 1.4);

// Alert rule (pure). Fires once when the price is at/below the target after having been above it (or after the target was set below the price).
// armed: false while the target was set at/above the current price, so setting a target never alerts instantly; it re-arms once the price is above target.
function alertDecision(it, price, now = Date.now()) {
  // line = the user's target; a heart without one alerts at a 10% drop from the price it was hearted at (it.wishPrice). Re-arming needs the price 3% above the line (a flicker around it is not a new alert);
  // one alert per product per 6 h unless the price falls a further 3% below the last alerted one. Returns the line as `target` so callers (message, email, tracker) use the same number.
  const line = it && it.target > 0 ? it.target : it && it.wish && it.wishPrice > 0 ? Math.round(it.wishPrice * 0.9) : 0;
  if (!(line > 0) || !(price > 0)) return { fire: false, patch: {}, target: 0 };
  if (price > line) return { fire: false, patch: price < line * 1.03 || (it.armed === true && it.notified == null) ? {} : { armed: true, notified: null }, target: line };
  const cool = it.notifiedAt > 0 && now - it.notifiedAt < 6 * 3600e3, fire = it.armed !== false && it.notified !== price && (it.notified == null || price < it.notified) && !(cool && !(it.notified != null && price < it.notified * 0.97));
  return { fire, patch: fire ? { notified: price, notifiedAt: now } : {}, target: line };
}

// Deal Scanner: a 0-100 score from observed prices only. Rows carry earned/max points so the card can show exactly why.
// Median of the price weighted by how long each price held (a step series: each point lasts until the next, the last until `now`). The plain median of points lets a few short dips pull the 'usual' price down.
const twMedian = (hist, from, now) => { const p = hist.filter(h => h[0] >= from); if (!p.length) return null; const segs = p.map((h, i) => [h[1], Math.max((i + 1 < p.length ? p[i + 1][0] : now) - h[0], 1)]).sort((x, y) => x[0] - y[0]), half = segs.reduce((s, x) => s + x[1], 0) / 2; let c = 0; for (const [v, w] of segs) { c += w; if (c >= half) return v; } return segs[segs.length - 1][0]; };
const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
// A pump = the price was lifted 15%+ above its older baseline in the last 45 days and is now "discounted" back to that baseline.
function pumpCheck(hist, price, now = Date.now()) {
  const recent = hist.filter(h => h[0] >= now - 45 * DAY && h[0] < now - DAY), older = hist.filter(h => h[0] < (recent[0] ? recent[0][0] : now - 45 * DAY) && h[0] >= now - 150 * DAY);
  if (!recent.length || older.length < 2) return null;
  const base = median(older.map(h => h[1])), peak = recent.reduce((a, h) => (h[1] > a[1] ? h : a), recent[0]);
  return peak[1] >= base * 1.15 && price <= base * 1.03 ? { base, peak: peak[1], at: peak[0] } : null;
}
// "X% off" vs what this product really sold for: the time-weighted 90-day typical price, from our own history only (null until there is enough of it).
// Any claim (for or against the MRP) needs 14+ days and 8+ prices behind it; below that it returns null. `days` says how long the history is. The price in force at the window start is carried in, so a long-held older price counts.
function honestDiscount(hist, price, mrp, now = Date.now()) {
  const u = usualPrice(hist, now); if (!(price > 0) || !u || !u.median) return null;
  const typical = u.price, real = Math.round((typical - price) / typical * 100), claimed = mrp && mrp > price ? Math.round((mrp - price) / mrp * 100) : 0;
  return { claimed, real, typical, days: u.days, n: u.n, inflated: claimed >= 10 && real <= claimed - 15 };
}
// The one line under the price about the MRP discount, from the same numbers and tone as the Deal label and verdict card. Never says "not a real discount" next to a Real Deal / Buy, and always says how many days it is based on. null = say nothing.
function discountNote(hd, tone, verdict) {
  if (!hd || !tone || tone === "unknown") return null;
  const basis = ` (based on ${hd.days} days)`, soft = tone === "real" || verdict === "buy";
  if (hd.inflated) return hd.real > 0 ? `really ${hd.real}% below its usual ${inr(hd.typical)}${basis}` : soft ? `usually ${inr(hd.typical)}, not the MRP${basis}` : `usually ${inr(hd.typical)}, not a real discount${basis}`;
  return hd.claimed >= 10 && hd.real > 0 ? `${hd.real}% below its usual price${basis}` : null;
}
// The price's story in one place, at the top of the verdict card: the scanner's warning, the distance from usual, and what the MRP discount is worth. null = nothing to say.
function priceInsight(hist, price, mrp, scan, verdict, now = Date.now()) {
  const hd = honestDiscount(hist, price, mrp, now), u = usualPrice(hist, now), usual = u ? u.price : 0, vs = u ? vsUsual(price, usual) : null;
  const off = mrp && mrp > price ? Math.round((1 - price / mrp) * 100) : 0, fake = /not a real discount/.test(discountNote(hd, scan.tone, verdict) || "");
  const versus = vs == null ? "" : vs > 0 ? `${vs}% above usual` : vs < 0 ? `${-vs}% below usual` : "At its usual price";
  const warn = scan.score != null && !/^(Above|Below) its usual price$|^Priced as usual$/.test(scan.headline) ? scan.headline : "", mrpText = off ? `${off}% off MRP ${inr(mrp)}` : "";
  const head = warn || versus || mrpText; if (!head) return null;
  const sub = [head === mrpText ? "" : mrpText, usual ? `usually ${inr(usual)}` : ""].filter(Boolean).join(" · ") + (fake ? ", not a real discount" : "") + (u ? ` (based on ${u.days} days)` : "");
  const tone = fake || scan.pump || scan.tone === "mirage" || vs >= 5 ? "bad" : verdict !== "wait" && (scan.tone === "real" || (vs != null && vs <= -5)) ? "good" : "";
  return { head, chip: warn ? versus : "", sub, tone };
}
const SCORE_LABELS = { real: "Real Deal", fair: "Fair Deal", meh: "Think Twice", mirage: "Deal Mirage" };
const scoreGrade = score => { const tone = score >= 75 ? "real" : score >= 50 ? "fair" : score >= 30 ? "meh" : "mirage"; return { score, tone, label: SCORE_LABELS[tone] }; };
// When a score is held down, the points shrink with it, so the rows shown always add up to the score shown.
const scaleRows = (rows, to) => { const raw = rows.reduce((a, r) => a + r.pts, 0); if (raw <= to) return rows; let sum = 0, given = 0; return rows.map(r => { sum += r.pts; const upto = Math.round(sum * to / raw), pts = upto - given; given = upto; return { ...r, pts }; }); };
function dealScan(hist, price, mrp, now = Date.now(), ref = null) {
  const w = windowStats(hist, now), cov = coverage(w);
  if (cov === "insufficient" && refUsable(ref, price, now)) { // too little of our own history: use what Amazon itself reported, capped because it is a range, not a series
    const spread = Math.max(ref.high - ref.low, 1), pos = Math.min(1, Math.max(0, (price - ref.low) / spread)), pts = Math.round(70 * (1 - pos)), score = Math.min(85, pts + (ref.high > ref.low ? 15 : 0));
    return { ...scoreGrade(score), source: "amazon", headline: price <= ref.low * 1.01 ? `At Amazon's ${ref.days}-day low` : pos > 0.8 ? `Near Amazon's ${ref.days}-day high` : `Inside Amazon's ${ref.days}-day range`, rows: [{ label: `Place in Amazon's ${ref.days}-day range`, value: `${inr(ref.low)} to ${inr(ref.high)}`, max: 70, pts }, { label: "Range reported by Amazon", value: ref.days + " days", max: 30, pts: score - pts }], coverage: "amazon" };
  }
  if (cov === "insufficient") return { score: null, label: "Not enough history", tone: "unknown", headline: "Keep browsing, HAULS needs a few more days of prices to score this deal.", rows: [] };
  const u = usualPrice(hist, now), pump = pumpCheck(hist, price, now), adv = mrp && mrp > price ? (mrp - price) / mrp : 0, inflated = adv >= 0.25 && price >= u.price * 0.95;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const vsMed = clamp((u.price - price) / u.price, -0.2, 0.2), fromLow = clamp((price - u.min) / u.min, 0, 0.3);
  const rows = [
    { label: "Price vs usual", value: inr(u.price), max: 30, pts: Math.round(30 * (vsMed + 0.2) / 0.4) },
    { label: "Distance from lowest", value: inr(u.min), max: 25, pts: Math.round(25 * (1 - fromLow / 0.3)) },
    pump ? { label: "Price pump detected", value: inr(pump.peak), max: 20, pts: 0, bad: true } : { label: "No price pump seen", value: "", max: 20, pts: 20 },
    inflated ? { label: "MRP discount looks inflated", value: Math.round(adv * 100) + "% off MRP", max: 15, pts: 0, bad: true } : { label: "Discount vs MRP", value: adv ? Math.round(adv * 100) + "% off" : "", max: 15, pts: adv ? 15 : 8 },
    { label: "Data behind this", value: `${u.n} prices, ${u.days} days`, max: 10, pts: cov === "high" ? 10 : 5 },
  ];
  const yr = hist.length && hist[0][0] <= now - 150 * DAY ? twMedian(hist, now - 365 * DAY, now) : null, aboveYear = !!yr && price > yr * 1.08; // with at least 5 months of data: a price clearly above most of the year's is not a "real deal", however it compares with the last 90 days
  const raw = clamp(rows.reduce((a, r) => a + r.pts, 0), 0, 100), score = pump ? Math.min(raw, 20) : aboveYear ? Math.min(raw, 74) : raw;
  const headline = pump ? "Price pump detected" : aboveYear ? "Higher than for most of this year" : inflated ? "Discount looks inflated" : price <= u.min * 1.02 ? "Near its lowest" : vsMed > 0.05 ? "Below its usual price" : vsMed < -0.05 ? "Above its usual price" : "Priced as usual";
  return { ...scoreGrade(score), headline, rows: scaleRows(rows, score), pump, noBuy: aboveYear || inflated, coverage: cov };
}

const VERDICT_WORDS = { buy: "Buy now", okay: "Fair price", wait: "Wait for savings", flat: "Price hasn't moved", unknown: "Early days" };
// The only source for the buy card, the price tag and the banner.
function judge(hist, price, mrp, now = Date.now(), ref = null, horizon = "1w") {
  if (!(price > 0)) { hist = []; ref = null; }
  const r = buyWait(hist, price, mrp, now, ref, horizon), sc = r.scan, u = r.deal.u, w = r.deal.w, v = r.verdict, amazon = r.source === "amazon", low = u ? u.min : amazon ? ref.low : null;
  const tag = v === "flat" || v === "unknown" ? null
    : u && v !== "wait" && u.days >= 7 && price <= u.min && u.max >= price * 1.01 ? { text: `Lowest in ${u.days} days`, tone: "good" }
    : v === "wait" && price - low >= 1 ? { text: `${inr(price - low)} above low`, tone: "warn" } : null;
  const vs = u ? vsUsual(price, u.price) : null;
  // how good a moment this is, for the card's colour: green shades to buy, yellow fair, orange wait, red when clearly overpriced (15% or more above usual, or a pumped price)
  const level = v === "buy" ? (sc.score >= 85 ? "great" : "good") : v === "okay" ? "fair" : v === "wait" ? (sc.pump || sc.tone === "mirage" || vs >= 15 ? "high" : "wait") : "none";
  return { verdict: v, level, word: VERDICT_WORDS[v], short: r.short, reasons: r.reasons,
    usual: u ? u.price : null, usualDays: u ? u.days : null, vs,
    score: sc.score, label: sc.label, tone: sc.tone, headline: sc.headline, rows: sc.rows, source: amazon ? "amazon" : "own", pump: sc.pump || null,
    insight: priceInsight(hist, price, mrp, v === "flat" ? { ...sc, tone: "fair" } : sc, v, now), // flat has no score, but its MRP claim is still checked
    tag, basis: amazon ? `Amazon's ${ref.days}-day range` : u ? `${u.n} prices over ${u.days} days` : `${w ? w.n : 0} price check${w && w.n === 1 ? "" : "s"} so far` };
}

// Seller intelligence (pure). Input comes from the page: {name, ships, href, text}. We describe what the page says, never judge honesty.
function sellerInfo(raw, title = "") {
  if (!raw || typeof raw !== "object") return null;
  const clean = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f-\u009f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
  let name = clean(raw.name, 80), ships = clean(raw.ships, 60); const href = String(raw.href || ""), text = clean(raw.text, 200);
  if (!name && text) { const m = text.match(/sold by\s+(.+?)(?:\s+and\s+fulfilled|\.|$)/i); if (m) name = clean(m[1], 80); }
  if (!name) return null;
  const firstParty = /^(amazon(\.in)?|amazon retail( india)?|appario retail|cloudtail( india)?)(\s*(pvt|private)?\.?\s*(ltd|limited)?\.?)?$/i.test(name) && !/third/i.test(text);
  const fba = /amazon/i.test(ships) || /fulfilled by amazon/i.test(text) || /isAmazonFulfilled=1/.test(href);
  const brand = clean(title, 80).split(/\s+/)[0].toLowerCase(), brandStore = !firstParty && brand.length >= 3 && name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(brand.replace(/[^a-z0-9]/g, "")) ;
  const kind = firstParty ? "Amazon" : brandStore ? "Brand store" : "3rd-party";
  const sid = (href.match(/[?&]seller=([A-Z0-9]{8,16})/) || [])[1] || null;
  const notes = [];
  notes.push(firstParty ? "Sold directly by the store itself." : brandStore ? "The seller's name matches the brand on the listing." : "Sold by an independent seller on the marketplace.");
  notes.push(fba ? "Shipped and handled by Amazon, so returns and delivery follow Amazon's own process." : ships ? `Shipped by ${ships}. Delivery and returns follow that seller's process.` : "The page does not say who ships it.");
  const tone = firstParty || brandStore ? "good" : fba ? "neutral" : "watch";
  return { name, ships, kind, fba, firstParty, tone, sid, notes };
}

// Seller signals 0-100 from what the page states (+ the seller's own rating when the offers list has been loaded). Descriptive, never a verdict on honesty.
function sellerScore(sl, rt) {
  if (!sl) return null;
  let sc = sl.firstParty ? 92 : sl.kind === "Brand store" ? 82 : sl.fba ? 62 : 38;
  if (rt && rt.rating) { if (rt.ratings >= 20) sc += Math.round((rt.rating - 3.5) * 12); else if (rt.rating <= 2) sc -= 10; }
  return Math.max(5, Math.min(98, sc));
}

// Seller signals from the seller's own public storefront (rating windows, % positive, volume). Returns {score|null, limited, r, pos, n, trend, reasons}.
// A seller with fewer than 30 ratings is "limited data": no number, no gauge. First-party/brand-store sellers keep their page-based score.
function sellerSignals(sl, d) {
  if (!sl) return null;
  const base = sellerScore(sl, null);
  if (!d || sl.firstParty) return { score: base, limited: false, source: "page", reasons: [] };
  if (d.n < 30) return { score: null, limited: true, n: d.n, r: d.stars, source: "storefront", reasons: [`Only ${d.n} rating${d.n === 1 ? "" : "s"} so far`] };
  const r = d.m12 && d.m12.n >= 30 ? d.m12.r : d.stars, pos = d.positive, reasons = [`${r}★ from ${d.n.toLocaleString("en-IN")} ratings`, `${pos}% positive${d.months ? ` (last ${d.months} months)` : " (lifetime)"}`];
  let trend = 0; if (d.m3 && d.life && d.m3.n >= 100 && d.life.n >= 500) { trend = Math.max(-10, Math.min(5, (d.m3.r - d.life.r) * 8)); if (d.m3.r - d.life.r <= -0.4) reasons.push(`Last 3 months ${d.m3.r}★, lifetime ${d.life.r}★`); }
  const score = Math.max(5, Math.min(98, Math.round(((r - 1) / 4) * 45 + pos * 0.25 + Math.min(15, Math.log10(d.n + 1) * 3) + trend + (sl.fba ? 6 : 0))));
  return { score, limited: false, r, pos, n: d.n, trend: d.m3 && d.life ? +(d.m3.r - d.life.r).toFixed(1) : 0, source: "storefront", reasons };
}
// Seller Intel v2a: a neutral tier from rating, % positive, recent trend, fulfilment and the price compared with the other sellers' New offers.
// No review-text or review-burst signals: those need a hand-labelled calibration set first. Wording is "worth a closer look", never an accusation.
// -> {tier: "fine"|"look"|"limited", label, flags:[string], gap: {pct, others}|null}
function sellerTier(sg, sl, offers, price) {
  const label = { fine: "Looks fine", look: "Worth a closer look", limited: "Limited data" };
  const others = (offers || []).filter(o => o && /^new/i.test(o.cond || "New") && !o.dormant && !o.here && o.price > 0 && !(sl && o.seller && sl.name && o.seller.toLowerCase() === sl.name.toLowerCase())).map(o => o.price).sort((a, b) => a - b);
  let gap = null; if (others.length >= 2 && price > 0) { const med = others.length % 2 ? others[(others.length - 1) / 2] : (others[others.length / 2 - 1] + others[others.length / 2]) / 2; gap = { pct: Math.round((med - price) / med * 100), others: others.length }; }
  if (sl && sl.firstParty) return { tier: "fine", label: label.fine, flags: [], gap };
  if (!sg || sg.limited || sg.source !== "storefront") return { tier: "limited", label: label.limited, flags: sg && sg.reasons ? sg.reasons.slice(0, 1) : [], gap };
  const flags = []; let pts = 0;
  if (sg.r < 3) { pts += 3; flags.push(`Rated ${sg.r}★ by ${sg.n.toLocaleString("en-IN")} buyers`); } else if (sg.r <= 3.5) { pts += 2; flags.push(`Rated ${sg.r}★ by ${sg.n.toLocaleString("en-IN")} buyers`); } else if (sg.r < 4) { pts += 1; flags.push(`Rated ${sg.r}★`); }
  if (sg.pos < 60) { pts += 3; flags.push(`Only ${sg.pos}% positive`); } else if (sg.pos < 70) { pts += 2; flags.push(`${sg.pos}% positive`); } else if (sg.pos < 85) { pts += 1; flags.push(`${sg.pos}% positive`); }
  if (sg.trend <= -0.4) { pts += 1; flags.push(`Recent ratings are ${Math.abs(sg.trend)}★ lower than usual`); }
  if (gap && gap.pct >= 25) { pts += 1; flags.push(`${gap.pct}% below the other sellers' usual price`); }
  if (sl && sl.fba && pts > 0 && sg.r >= 3 && sg.pos >= 60) pts -= 1; // the platform ships and handles returns: one step lower, but never clears a poor rating
  return { tier: pts >= 3 || (pts >= 2 && flags.length >= 2) ? "look" : "fine", label: pts >= 3 || (pts >= 2 && flags.length >= 2) ? label.look : label.fine, flags, gap };
}
function sellerChange(prev, cur) { return prev && cur && prev !== cur ? `Seller changed from ${prev} to ${cur} since your last visit.` : null; }

const priceConfidence = (source, price, mrp) =>
  !price ? { level: "none", note: "Price could not be reliably determined." }
    : source === "jsonld" ? { level: "high", note: "Read from the page's structured product data." }
    : source === "dom" ? { level: mrp && mrp < price ? "low" : "medium", note: mrp && mrp < price ? "Price from page layout; it disagrees with the MRP, so double-check." : "Price detected from the page layout." }
    : { level: "low", note: "Price inferred from page metadata." };

// Free tier meters server-costly things only (plan section 5): distinct products looked up per month + tracked items.
const LIMITS = { free: { tracked: 50 }, pro: { tracked: 50 }, max: { tracked: 50 } }; // HAULS is free; everyone can track up to 50 products (the database enforces the same, migration 0022)

// Latest price movement: current price vs the most recent *different* observed price.
function lastChange(hist) {
  const n = hist.length; if (n < 2) return null; const cur = hist[n - 1][1];
  for (let i = n - 2; i >= 0; i--) if (hist[i][1] !== cur) return { delta: cur - hist[i][1], pct: (cur - hist[i][1]) / hist[i][1], from: hist[i][1], at: hist[i][0] };
  return null;
}
if (typeof module !== "undefined") module.exports = { judge, usualPrice, priceInsight, honestDiscount, discountNote, twMedian, sellerTier, HORIZONS, sellerSignals, alertDecision, sellerScore, historyTextTrusted, HISTORY_UNTRUSTED, parseAmazonHistoryText, refUsable, sellerInfo, sellerChange, dealScan, pumpCheck, lastChange, windowStats, dealStrength, buyWait, priceConfidence, LIMITS, inr, DAY };
