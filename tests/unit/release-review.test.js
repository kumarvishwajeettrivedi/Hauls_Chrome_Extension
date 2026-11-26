// Findings from the pre-release code and security reviews (26 Nov 2026), each pinned.
const assert = require("assert"), D = 864e5, NOW = Date.UTC(2026, 10, 26);
Object.assign(global, require("../../extension/match.js"));
const A = require("../../extension/analysis.js"), C = require("../../extension/compare.js"), B = require("../../extension/bestprice.js");
global.BRANDS = require("../../extension/brands.js").BRANDS;
let ok = 0, bad = 0; const t = async (n, f) => { try { await f(); ok++; } catch (e) { bad++; console.log("  FAIL " + n + "\n       " + String(e.message).split("\n").slice(0, 3).join(" ")); } };
(async () => {
  await t("a verdict that is not Buy never sits beside Real Deal, at any horizon", () => {
    for (const price of [820, 830, 840, 850, 860, 880, 900]) for (const hz of ["3d", "1w", "1m"]) { const h = [[NOW - 80 * D, 800], [NOW - 70 * D, 1000], [NOW - 60 * D, 1000], [NOW - 50 * D, 1010], [NOW - 40 * D, 1000], [NOW - 30 * D, 990], [NOW - 20 * D, 1000], [NOW - 10 * D, 1000], [NOW - 3 * D, 1000], [NOW, price]];
      const j = A.judge(h, price, 1000, NOW, null, hz); assert.ok(j.verdict === "buy" || j.tone !== "real", `${price} ${hz}: ${j.verdict} beside ${j.label} ${j.score}`); } });
  await t("a brand is matched by its name, not by a shared first few letters", () => {
    for (const x of ["Metronaut", "Sugar Free", "Arrowmax", "Campus Sutra"]) assert.strictEqual(C.cmpBrandOf(x), null, x);
    for (const [x, name] of [["boAt", "boAt"], ["Metro Shoes", "Metro"], ["Sugar Cosmetics", "Sugar"], ["Man Company", "Man Company"], ["The Derma Co", "The Derma Co"], ["Sleepy Owl Coffee", "Sleepy Owl"], ["Levi's", "Levi's"]]) assert.strictEqual((C.cmpBrandOf(x) || {}).name, name, x); });
  const store = {}; global.chrome = { storage: { session: { get: async k => (k in store ? { [k]: store[k] } : {}), set: async o => Object.assign(store, JSON.parse(JSON.stringify(o))) } }, permissions: { contains: async () => false } };
  await t("an automatic compare sends no cookies; a pressed one does", async () => { const seen = []; const f = async (u, o) => { seen.push(o.credentials); return { ok: true, text: async () => "<html>" + "x".repeat(200000) + "</html>" }; };
    await C.cmpFind({ title: "boAt Airdopes 141", brand: "boAt", site: "Myntra", price: 999, auto: true }, f, 1e12); assert.deepStrictEqual([...new Set(seen)], ["omit"]); seen.length = 0;
    await C.cmpFind({ title: "boAt Airdopes 161", brand: "boAt", site: "Myntra", price: 999 }, f, 1e12); assert.deepStrictEqual([...new Set(seen)], ["include"]); });
  await t("a shop that keeps answering with a challenge page is left alone longer each time", async () => { delete store.cmpBreak; const f = async () => ({ ok: true, text: async () => "<html>captcha</html>" });
    for (let i = 0; i < 3; i++) await C.cmpFind({ title: "boAt Airdopes " + (200 + i), brand: "boAt", site: "Myntra", price: 999, auto: true }, f, 1e12 + i * 5 * 36e5);
    assert.strictEqual(store.cmpBreak.Amazon.n, 3, JSON.stringify(store.cmpBreak.Amazon)); });
  await t("a brand site's result link must be https", () => { const body = JSON.stringify({ resources: { results: { products: [{ title: "a", price: "5", url: "http://www.boat-lifestyle.com/products/a" }] } } }); assert.deepStrictEqual(C.cmpParseShopify(body, "www.boat-lifestyle.com", "boAt"), []); });
  console.log(`release-review: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
