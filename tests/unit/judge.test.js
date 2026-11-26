// judge(): the one source for the buy card, the price tag and the banner. Named audit cases (A2, A3) plus a seeded property test of every invariant.
const assert = require("assert"), A = require("../../extension/analysis.js");
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const D = 864e5, NOW = Date.UTC(2026, 10, 26, 12), inr = A.inr;
const pts = (list) => list.map(([d, p]) => [NOW - d * D, p]);
const J = (h, price, mrp = null, ref = null, hz = "1w") => A.judge(h, price, mrp, NOW, ref, hz);
const WORDS = { buy: "Buy now", okay: "Fair price", wait: "Wait for savings", flat: "Price hasn't moved", unknown: "Early days" };
const KEYS = ["verdict", "level", "word", "short", "reasons", "usual", "usualDays", "vs", "score", "label", "tone", "headline", "rows", "source", "pump", "insight", "tag", "basis"].sort();

// ---- named cases
{ // A3: an unchanged price is not a deal, whatever the MRP claims
  const h = pts([21, 18, 15, 12, 9, 6, 3, 0].map(d => [d, 999])), r = J(h, 999, 2499);
  ok(r.verdict === "flat" && r.word === WORDS.flat && r.tag === null && r.score === null && r.tone === "unknown", "flat: " + JSON.stringify(r));
  ok(r.usual === 999 && r.vs === 0 && r.basis === "8 prices over 21 days", "flat keeps its facts: " + r.basis);
  ok(r.insight && /not a real discount/.test(r.insight.sub) && r.insight.tone === "bad", "the MRP claim is still called out: " + JSON.stringify(r.insight));
  const few = J(pts([[21, 999], [10, 999], [0, 999]]), 999, 2499);
  ok(few.verdict === "flat" && !/not a real/.test(few.insight.sub), "three prices: flat, but too few to judge the MRP claim");
  for (const z of ["3d", "1m"]) assert.deepStrictEqual(J(h, 999, 2499, null, z), r, "horizon never changes flat " + z); n++;
}
{ // A3: "Lowest in 1 days" beside "Early days"
  const r = J(pts([[1, 600], [0, 500]]), 500);
  ok(r.verdict === "unknown" && r.tag === null && r.score === null && r.usual === null && r.basis === "2 price checks so far", JSON.stringify(r));
  ok(J(pts([[0, 500]]), 500).basis === "1 price check so far", "singular");
  ok(J(pts([[6, 600], [3, 600], [0, 500]]), 500).tag === null, "under 7 days: no Lowest tag");
}
{ // A2: below usual but well above the lowest seen must not read "Real Deal" + "Wait for savings"
  const h = []; for (let d = 60; d >= 0; d -= 3) h.push([NOW - d * D, d > 45 ? 1000 : d > 39 ? 840 : d > 2 ? 1000 : 920]);
  const r = J(h, 920);
  ok(r.verdict === "okay" && r.vs === -8 && r.usual === 1000 && r.score <= 74 && r.tone === "fair", "one story: " + [r.verdict, r.vs, r.score, r.tone]);
  ok(r.rows.reduce((a, x) => a + x.pts, 0) === r.score, "rows add up to the score shown");
}
{ // a real drop: buy, tag, one usual
  const h = pts([[89, 1500], [70, 1500], [55, 1490], [40, 1500], [30, 1500], [20, 1510], [10, 1500], [0, 1200]]), r = J(h, 1200, 1800);
  ok(r.verdict === "buy" && r.tone === "real" && r.usual === 1500 && r.vs === -20 && r.source === "own", JSON.stringify(r));
  ok(r.tag.text === "Lowest in 89 days" && r.tag.tone === "good" && r.basis === "8 prices over 89 days", r.tag.text + " | " + r.basis);
}
{ // a price that has barely moved is not "Buy now", and a lowest tag needs a price at least 1% higher
  const r = J(pts([[30, 1000], [20, 1005], [10, 1000], [0, 1000]]), 1000);
  ok(r.verdict === "okay" && r.tag === null, "near-flat: " + [r.verdict, r.tag]);
  ok(J(pts([[30, 1000], [20, 1005], [10, 1000], [0, 1000]]), 1000, null, null, "3d").verdict !== "flat", "not flat");
}
{ // wait: the tag says how far above the low
  const r = J(pts([[40, 900], [30, 1000], [20, 1000], [0, 1100]]), 1100);
  ok(r.verdict === "wait" && r.tag.text === "₹200 above low" && r.tag.tone === "warn" && r.tone !== "real", JSON.stringify(r.tag));
}
{ // Amazon's range only
  const ref = { days: 30, low: 499, high: 579, at: NOW }, r = J(pts([[0, 499]]), 499, 1599, ref);
  ok(r.verdict === "buy" && r.source === "amazon" && r.basis === "Amazon's 30-day range" && r.usual === null && r.vs === null && r.tag === null && ["real", "fair"].includes(r.tone), JSON.stringify(r));
  const f = J(pts([[0, 499]]), 499, 1599, { ...ref, high: 499 });
  ok(f.verdict === "flat" && f.score === null && f.tag === null && f.basis === "Amazon's 30-day range", "a range with one price in it has not moved: " + f.verdict);
  ok(J(pts([[0, 579]]), 579, 0, ref).tag.text === "₹80 above low", "above Amazon's low");
}
{ // the price in force when the 90-day window opened counts
  const h = pts([[132, 1000], [18, 800], [12, 800], [6, 800], [0, 800]]), r = J(h, 800);
  ok(r.verdict !== "flat" && r.tag && r.tag.text === "Lowest in 18 days", "carried-in price is part of the window: " + r.verdict);
}
{ const r = J([], 0); ok(r.verdict === "unknown" && r.score === null && r.basis === "0 price checks so far", "no price: unknown"); }

// ---- property test
let seed = 20261126; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = a => a[int(0, a.length - 1)];
const SHAPES = ["flat", "nearflat", "rising", "falling", "spikes", "sparse", "walk", "pumped", "old"];
function gen(shape) {
  const base = pick([9, 99, 499, 499.5, 1299, 15000, 120000]), len = shape === "sparse" ? int(1, 4) : int(3, 60), span = shape === "sparse" ? int(0, 120) : pick([int(1, 12), int(13, 89), int(90, 400)]);
  const ages = Array.from({ length: len }, () => rnd() * span).sort((a, b) => b - a); ages[0] = span; if (rnd() < 0.8) ages[len - 1] = 0;
  let p = base;
  const h = ages.map((d, i) => { const f = i / Math.max(len - 1, 1);
    if (shape === "flat") p = base; else if (shape === "nearflat") p = base * (rnd() < 0.2 ? 1 + rnd() * 0.012 : 1);
    else if (shape === "rising") p = base * (1 + f * 0.5); else if (shape === "falling") p = base * (1.5 - f * 0.5);
    else if (shape === "spikes") p = base * (rnd() < 0.15 ? pick([0.6, 0.8, 1.3, 1.8]) : 1); else if (shape === "pumped") p = base * (d < 40 && d > 3 ? 1.35 : 1);
    else if (shape === "old") p = base * (d > 90 ? pick([0.7, 1, 1.4]) : 1); else p = Math.max(1, p * (0.9 + rnd() * 0.2));
    return [NOW - d * D, shape === "walk" || shape === "rising" || shape === "falling" ? Math.round(p) : +p.toFixed(1)];
  });
  const last = h[h.length - 1][1], lo = Math.min(...h.map(x => x[1]));
  const price = shape === "flat" ? base : rnd() < 0.55 ? last : pick([lo, lo * 0.9, last * 0.92, last * 1.01, last * 1.06, Math.round(last * (0.7 + rnd() * 0.6)), lo + 0.4, lo * 1.09]);
  const mrp = pick([null, 0, price, price * 1.1, price * 1.4, price * 3, base * 2]);
  const ref = rnd() < 0.45 ? null : (() => { const low = Math.round(price * pick([0.7, 0.9, 0.995, 1, 1.1])), high = pick([low, low + 1, Math.round(low * 1.2), Math.round(low * 2)]); return { days: pick([30, 90, 365]), low: rnd() < 0.15 ? price : low, high: rnd() < 0.15 ? price : Math.max(low, high), at: NOW - pick([0, 3, 30]) * D }; })();
  if (ref && ref.high < ref.low) ref.high = ref.low;
  return { h, price, mrp, ref };
}
const strings = (o, out = []) => { if (typeof o === "string") out.push(o); else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) if (k !== "pump") strings(v, out); return out; };
function check({ h, price, mrp, ref }, r) {
  const ctx = () => JSON.stringify({ price, mrp, ref, h: h.map(x => [+((NOW - x[0]) / D).toFixed(2), x[1]]), r });
  const must = (c, m) => { if (!c) assert.fail(m + " :: " + ctx()); };
  assert.deepStrictEqual(Object.keys(r).sort(), KEYS);
  must(r.word === WORDS[r.verdict] && r.short && r.basis && Array.isArray(r.reasons) && r.reasons.length, "shape");
  must({ buy: ["great", "good"], okay: ["fair"], wait: ["wait", "high"], flat: ["none"], unknown: ["none"] }[r.verdict].includes(r.level), "the colour level agrees with the verdict: " + r.level);
  if (r.level === "great") must(r.score >= 85, "great is earned");
  if (r.level === "wait") must(!r.pump && !(r.vs >= 15), "an overpriced wait is red, not orange");
  must(r.score === null ? r.tone === "unknown" : Number.isInteger(r.score) && r.score >= 0 && r.score <= 100 && r.tone === (r.score >= 75 ? "real" : r.score >= 50 ? "fair" : r.score >= 30 ? "meh" : "mirage"), "score and tone");
  must(r.rows.every(x => x.pts >= 0 && x.pts <= x.max) && (r.score === null ? !r.rows.length : r.rows.reduce((a, x) => a + x.pts, 0) === r.score), "rows add up");
  const inside = h.filter(x => x[0] >= NOW - 90 * D), before = h.filter(x => x[0] < NOW - 90 * D).pop(), win = (before ? [before, ...inside] : inside).map(x => x[1]);
  const days = inside.length ? Math.max(1, Math.round((NOW - inside[0][0]) / D)) : 0, enough = inside.length >= 3 && days >= 7;
  must((r.usual !== null) === (enough && r.source === "own"), "usual exactly when own history is enough");
  must((r.usual === null) === (r.usualDays === null) && (r.usual === null) === (r.vs === null), "usual, days and vs travel together");
  if (r.usual !== null) must(Number.isInteger(r.vs) && r.vs === (Math.round((price - r.usual) / r.usual * 100) || 0) && r.usualDays === days && r.basis === `${inside.length} prices over ${days} days`, "vs and basis");
  // one usual price
  const text = strings(r).join(" | ");
  must(!/average|typical|median/i.test(text), "no second kind of usual");
  for (const m of text.matchAll(/usual(?:ly)?(?: price)?(?: of)? (₹[\d,]*\d)/gi)) must(r.usual !== null && m[1] === inr(r.usual), "second usual " + m[1]);
  for (const x of r.rows) if (/usual/i.test(x.label) && x.value) must(x.value === inr(r.usual), "usual row");
  const low = r.source === "amazon" ? ref.low : Math.min(...win), allowed = new Set([price, r.usual, low, mrp, price - low, r.pump && r.pump.peak, ref && ref.low, ref && ref.high].filter(v => v != null).map(inr));
  for (const m of text.match(/₹[\d,]*\d/g) || []) must(allowed.has(m), "unexplained amount " + m);
  if (r.verdict === "buy") must((r.tone === "real" || r.tone === "fair") && (r.vs === null || r.vs <= 5), "buy needs a good score at or near usual");
  if (r.verdict === "buy") must(!/inflated|pump|above|higher/i.test(r.headline) && !(r.insight && r.insight.tone === "bad" && /not a real discount/.test(r.insight.sub)), "buy beside a warning");
  if (r.verdict === "wait") { must(r.tone !== "real", "wait is never a Real Deal"); must(!/^Below its usual/.test(r.headline) && !(r.insight && r.insight.tone === "good"), "wait beside praise"); }
  if (enough && inside.every(x => x[1] === price) && win.every(v => v === price)) must(r.verdict === "flat", "an unchanged price is flat");
  if (r.verdict === "flat") { must(r.source === "own" ? enough && win.every(v => v === price) : ref.low === price && ref.high === price, "flat only when unchanged"); must(r.tag === null && r.score === null && !/grab|good time|buy/i.test(r.short + r.headline), "flat gives no buy advice"); }
  if (r.verdict === "unknown") must(r.score === null && r.tag === null && r.usual === null && / so far$/.test(r.basis), "unknown");
  if (r.tag) {
    const lowest = r.tag.text.match(/^Lowest in (\d+) days$/);
    if (lowest) must(r.tag.tone === "good" && r.source === "own" && enough && +lowest[1] === days && days >= 7 && price <= Math.min(...win) && Math.max(...win) >= price * 1.01 && r.verdict !== "wait", "lowest tag");
    else must(r.tag.tone === "warn" && r.verdict === "wait" && price - low >= 1 && r.tag.text === `${inr(price - low)} above low`, "above-low tag");
  }
}
const seen = {}, levels = {}; let made = 0;
for (let i = 0; i < 6000; i++) {
  const c = gen(SHAPES[i % SHAPES.length]), got = ["3d", "1w", "1m"].map(z => J(c.h, c.price, c.mrp, c.ref, z)); made++;
  got.forEach(r => { check(c, r); seen[r.verdict + "/" + r.source] = (seen[r.verdict + "/" + r.source] || 0) + 1; levels[r.level] = (levels[r.level] || 0) + 1; });
  const [a, b, m] = got;
  for (const k of ["usual", "usualDays", "vs", "score", "label", "tone", "headline", "basis"]) assert.strictEqual(a[k], b[k], k + " does not depend on the horizon"), assert.strictEqual(m[k], b[k], k);
  if (b.verdict === "flat" || b.verdict === "unknown") assert.deepStrictEqual([a, m], [b, b], "horizon never changes " + b.verdict);
  else assert.ok([a, m].every(x => ["buy", "okay", "wait"].includes(x.verdict)));
}
for (const k of ["great", "good", "fair", "wait", "high", "none"]) ok(levels[k] > 20, `the generator reaches the ${k} colour: ${levels[k]}`);
for (const k of ["buy/own", "okay/own", "wait/own", "flat/own", "unknown/own", "buy/amazon", "okay/amazon", "wait/amazon", "flat/amazon"]) ok(seen[k] > 20, `the generator reaches ${k}: ${seen[k]}`);
// the same invariants on real Amazon series, at every past date
const S = require("../fixtures/amazon-history/real-series-2026-10-17.json").series;
for (const s of S) for (let i = 0; i < s.points.length; i++) for (const z of ["3d", "1w", "1m"]) {
  const h = s.points.slice(0, i + 1).map(([t, p]) => [t + NOW - s.points[i][0], p]); check({ h, price: h[i][1], mrp: s.mrp, ref: null }, J(h, h[i][1], s.mrp, null, z)); made++;
}
ok(made >= 500, "at least 500 histories: " + made);
console.log(`judge: ${n} passed (${made} generated and real histories, 3 horizons), 0 failed`);
