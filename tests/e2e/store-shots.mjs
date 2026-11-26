// Chrome Web Store images from the real extension with SAMPLE data: five 1280x800 screenshots and the 440x280 promo tile.
// Run: node tests/e2e/store-shots.mjs
import { readFileSync } from "node:fs";
import { withExt, seed, sleep } from "./lib/ext.mjs";
import { openPage } from "./lib/panel.mjs";
import { D, seedItem, routeProduct } from "./lib/fixtures.mjs";
const OUT = new URL("../../store-assets/", import.meta.url).pathname, now = Date.now();
const logo = "data:image/png;base64," + readFileSync(new URL("../../extension/icons/icon-128.png", import.meta.url)).toString("base64");
const hist = (k = 1) => [[75, 1299], [62, 1249], [50, 1199], [41, 1299], [33, 1099], [24, 1149], [17, 999], [9, 1049], [.04, 830]].map(([d, v]) => [now - d * D, Math.round(v * k)]);
const title = "Sample Wireless Earbuds, Black";
// simple drawn product pictures, so no real brand's photo appears
const PICS = {}, pic = (name, body) => { PICS[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#eef0f6"/>${body}</svg>`; return `https://m.media-amazon.com/sample/${name}.svg`; }; // https only (the extension refuses other picture addresses); answered locally below
const buds = pic("buds", '<rect x="24" y="40" width="52" height="34" rx="16" fill="#131316"/><circle cx="36" cy="30" r="9" fill="#131316"/><circle cx="64" cy="30" r="9" fill="#131316"/>'), watch = pic("watch", '<rect x="38" y="10" width="24" height="80" rx="7" fill="#55555e"/><rect x="28" y="28" width="44" height="44" rx="13" fill="#131316"/>'), bottle = pic("bottle", '<rect x="42" y="14" width="16" height="12" rx="3" fill="#131316"/><rect x="34" y="24" width="32" height="64" rx="10" fill="#8b93a7"/>');
// the left side of a screenshot: one headline over the shop page; the panel on the right is the real one
const caption = (p, head, sub) => p.evaluate(([head, sub, logo]) => { document.getElementById("shot")?.remove(); const d = document.createElement("div"); d.id = "shot";
  d.style.cssText = "position:fixed;left:0;top:0;width:900px;height:800px;z-index:2147483000;background:#f8f3f0;font-family:system-ui,-apple-system,sans-serif;color:#131316;box-sizing:border-box;padding:0 90px;display:flex;flex-direction:column;justify-content:center";
  const img = new Image(); img.src = logo; img.style.cssText = "width:72px;height:72px;margin-bottom:34px"; const h = document.createElement("h1"); h.textContent = head; h.style.cssText = "margin:0 0 20px;font-size:58px;line-height:1.08;letter-spacing:-.02em;max-width:620px";
  const t = document.createElement("p"); t.textContent = sub; t.style.cssText = "margin:0;font-size:24px;line-height:1.5;max-width:560px;color:#3a3a42"; const n = document.createElement("p"); n.textContent = "Shown with sample data"; n.style.cssText = "position:absolute;left:90px;bottom:28px;margin:0;font-size:15px;color:#55555e";
  d.append(img, h, t, n); document.documentElement.append(d); }, [head, sub, logo]);
await withExt({ viewport: { width: 1280, height: 800 }, autoCompare: true }, async ({ ctx, sw, extId }) => {
  await ctx.route("https://m.media-amazon.com/sample/**", r => r.fulfill({ contentType: "image/svg+xml", body: PICS[r.request().url().split("/").pop().replace(".svg", "")] }));
  await sw.evaluate(() => { // made-up answers for the store, seller and grocery lookups: nothing reaches a real shop
    globalThis.cmpFind = async () => ({ results: [{ store: "Flipkart", price: 799, url: "https://www.flipkart.com/x/p/itm1", confidence: "Exact", checks: [] }, { store: "Croma", price: 899, url: "https://www.croma.com/x/p/1", confidence: "Exact", checks: [] }, { store: "Reliance Digital", price: 949, url: "https://www.reliancedigital.in/x", confidence: "Likely", checks: [{ k: "Brand", v: "Sample", ok: true }, { k: "Colour", v: "differs", ok: false }] }], failed: [], near: [], checked: 3, none: [] });
    globalThis.offSeller = async () => ({ data: { stars: 4.4, positive: 88, n: 2400, months: 12, m12: { r: 4.4, n: 900 }, m3: { r: 4.5, n: 200 }, life: { r: 4.4, n: 2400 } } });
    const g = (store, name, pack, price, mrp, per, cheapest) => ({ store, name, pack, price, mrp, image: `data:image/svg+xml;utf8,` + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="18" y="34" width="64" height="36" rx="6" fill="${store === "DMart" ? "#f2c744" : store === "Blinkit" ? "#f6dd7a" : "#e9b949"}"/><rect x="28" y="44" width="44" height="16" rx="3" fill="#fff" opacity=".85"/></svg>`), inStock: true, cheapest, perLabel: per, url: "https://blinkit.com/s/?q=butter" });
    globalThis.groceryAt = async () => ({ items: [g("DMart", "Sample Butter", "500 g", 268, 305, "₹536/kg", true), g("Blinkit", "Sample Butter", "500 g", 285, 305, "₹570/kg"), g("JioMart", "Sample Butter", "500 g", 292, 305, "₹584/kg"), g("Blinkit", "Sample Butter Unsalted", "100 g", 60, 62, "₹600/kg"), g("DMart", "Sample Garlic Butter", "100 g", 70, 75, "₹700/kg")], errors: [], later: [] });
    return cache.set("geo", "560001", { lat: 12.97, lon: 77.59, pin: "560001" }, 36e5); });
  const items = { ...seedItem("B0TESTPRD1", hist(), { title, image: buds, wish: true, target: 750 }), ...seedItem("B0TESTPRD2", hist(2.4), { title: "Sample Smartwatch, 1.8 inch", image: watch, wish: true, target: 1900 }), ...seedItem("B0TESTPRD3", hist(.6), { title: "Sample Steel Water Bottle, 1 L", image: bottle, wish: true }) };
  await seed(sw, { items, pin: "560001", horizon: "1w" });
  const { panel, p } = await openPage(ctx, await routeProduct(ctx, { id: "B0TESTPRD1", price: 830, mrp: 1299, title, seller: { name: "Sample Retail", ships: "Amazon", fba: true } }));
  await panel.waitKnob(); await panel.open(); await sleep(2500);
  const shot = async (n, head, sub) => { await caption(p, head, sub); await sleep(900); await p.screenshot({ path: OUT + n + ".png" }); console.log(n); };
  await shot("1-price-history", "Is this a good price?", "Price history and a plain buy-or-wait answer, right on the product page.");
  await panel.ev(function () { const m = this.querySelector("main"), card = [...m.children].find(c => c.matches(".cmp") || c.querySelector(".cmp")); m.scrollTo({ top: m.scrollTop + card.getBoundingClientRect().top - m.getBoundingClientRect().top - 10, behavior: "instant" }); }); await sleep(900);
  await shot("2-compare-stores", "Check other stores first", "The same product on other shopping sites, with what matches and what does not.");
  await panel.tab(2); await sleep(900); await shot("3-watchlist-alerts", "Know when the price drops", "Set your price and track up to 50 products, free. Alerts need a Google sign-in.");
  await panel.tab(1); await sleep(600); await panel.type("main input", "560001", { i: 0 }); await panel.type("main input", "sample butter", { i: 1 }); await p.keyboard.press("Enter"); await panel.waitFor(".ggrid .card", 10000); await sleep(900);
  await shot("4-grocery", "Groceries for your pincode", "Blinkit, DMart and JioMart side by side, with the price per kg or litre.");
  const s = await ctx.newPage(); await s.goto(`chrome-extension://${extId}/options.html`); await sleep(1200); await s.screenshot({ path: OUT + "5-settings.png" }); console.log("5-settings");
  const t = await ctx.newPage(); await t.setViewportSize({ width: 440, height: 280 });
  await t.setContent(`<body style="margin:0;width:440px;height:280px;background:#014BAA;color:#fff;font-family:system-ui,-apple-system,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 36px;box-sizing:border-box"><div style="display:flex;align-items:center;gap:16px"><img src="${logo}" style="width:68px;height:68px;border-radius:50%;box-shadow:0 0 0 3px #fff"><b style="font-size:48px;letter-spacing:-.01em">HAULS</b></div><div style="margin-top:22px;font-size:28px;font-weight:700">Don't buy blind</div><div style="margin-top:8px;font-size:17px;line-height:1.45;opacity:.92">Price history and buy-or-wait answers for Indian shopping sites</div></body>`);
  await sleep(500); await t.screenshot({ path: OUT + "promo-small-440x280.png" }); console.log("promo");
});
