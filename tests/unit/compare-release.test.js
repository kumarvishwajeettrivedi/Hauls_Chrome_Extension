// Release audit 2026-11-26: B2 (correct brand-site rows rejected), B3 (generic shoes "Likely the same"), A12 (all stores failed).
const assert = require("assert"), M = require("../../extension/match.js");
Object.assign(global, { mtQuery: M.mtQuery, mtChecks: M.mtChecks, mtFacts: M.mtFacts, mtCompare: M.mtCompare, mtAlnum: s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "") });
const C = require("../../extension/compare.js");
let n = 0; const bad = [];
const T = (src, brand, cand, want, why, extra) => { const r = M.mtCompare(M.mtFacts(src, brand), { title: cand, brand, ...extra }); n++; if (r.verdict !== want) bad.push(`want=${want} got=${r.verdict} [${r.conflicts}] ${why}: ${cand}`); };

// ---- B2: "skin" on a body-care product is human skin, not a device skin (first pair REAL) ----
const MAMA = "Mamaearth Vitamin C Face Wash for Women & Men 250ml- Toxin-Free", MAMAC = "Vitamin C Face Wash with Vitamin C and Turmeric for Skin Illumination - 250ml";
T(MAMA, "Mamaearth", MAMAC, "likely", "real miss; capped at Likely, never Same product");
T(MAMA, "Mamaearth", MAMAC.replace("250ml", "100ml"), null, "size conflict stays strict");
T(MAMA, "Mamaearth", "Ubtan Face Wash with Turmeric for Skin Illumination - 250ml", null, "another line");
T(MAMA, "Mamaearth", MAMAC + " (Pack of 2)", null, "pack size");
T("Mamaearth Vitamin C Face Wash for Oily Skin 250ml", "Mamaearth", "Mamaearth Vitamin C Face Wash for Oily Skin 250ml Combo", null, "'skin' on the page no longer switches the accessory check off");
T("Apple iPhone 16 128 GB", "Apple", "Apple iPhone 16 128 GB Matte Skin", null, "a device skin is still an accessory");
T("Apple iPhone 16 128 GB", "Apple", "Apple iPhone 16 128 GB Cream Skin Wrap", null, "cream is also a colour");
T("Sony PlayStation 5 Slim Console", "Sony", "Sony PlayStation 5 Slim Console Skins", null, "console skins");
assert.ok(!/toxin/.test(M.mtQuery(MAMA, "Mamaearth")), "'Toxin-Free' is a claim, not part of the name"); n++;

// ---- B2: a brand's own site may title a product with its line name only (first pair REAL) ----
const FAN = "atomberg Renesa Enzel 1200mm BLDC Ceiling Fan with Remote", own = { own: true };
T(FAN, "atomberg", "Renesa Enzel", "likely", "real miss; capped at Likely", own);
T(FAN, "atomberg", "Renesa Enzel Ceiling Fan", "likely", "line name plus part of the page's category", own);
T(FAN, "atomberg", "Renesa Enzel", null, "a marketplace listing gets no such allowance");
for (const [c, why] of [["Renesa", "half the line name"], ["Renesa Elan", "other line"], ["Renesa Enzel Table Fan", "other category"], ["Renesa Enzel Remote", "spare part"], ["Renesa Enzel 900mm", "size conflict"], ["Renesa Enzel Plus", "version"], ["Renesa Enzel Spare", "spare"]]) T(FAN, "atomberg", c, null, why, own);
T("atomberg Renesa Ceiling Fan", "atomberg", "Renesa", null, "a one-word line name is not enough", own);
{ const body = JSON.stringify({ resources: { results: { products: [{ title: "Renesa Enzel", price: "3999", url: "/products/a" }] } } }), rows = C.cmpParseShopify(body, "atomberg.com", "atomberg"), best = C.cmpPick(C.cmpIdentity(FAN, "atomberg"), rows, 4299);
  assert.equal(best && best.confidence, "Likely", "brand-site row end to end"); n++; }

// ---- B3: shoes and clothing need a shared line or model name (titles synthetic, shaped like the live Myntra case) ----
const TREK = "ASIAN Men Trekking Shoes";
T(TREK, "ASIAN", "ASIAN Trekking Shoes For Men", null, "brand and generic words only");
T("ASIAN Men Black Waterproof Hiking Trekking Shoes", "ASIAN", "ASIAN Men Waterproof Hiking & Trekking Shoes", null, "more generic words");
T("ASIAN Men Trekking Shoes 8", "ASIAN", "ASIAN Trekking Shoes For Men Black , 8", null, "a shared shoe size is not a model");
T("Peter England Men Slim Fit Cotton Trousers", "Peter England", "Peter England Men Slim Fit Cotton Trousers", null, "the brand's own words are not a line name");
T("Jockey Men's Cotton Vest Pack of 2", "Jockey", "Jockey Men's Cotton Vest Pack of 2", null, "a pack count is not a line name");
T("ASIAN Men Delta Trekking Shoes", "ASIAN", "ASIAN Delta Trekking Shoes For Men", "likely", "shared line name");
T("ASIAN Men Delta Trekking Shoes", "ASIAN", "ASIAN Trekking Shoes For Men", null, "line name missing on the listing");
T("ASIAN Men Wonder-13 Sports Running Shoes", "ASIAN", "ASIAN Wonder-13 Sports Running Shoes For Men", "exact", "shared line and number");
T("ASIAN Men Trekking Shoes UK8 XXL", "ASIAN", "ASIAN Trekking Shoes For Men UK8 XXL", null, "size codes are not names");
T("HP 15, Intel Core i5 13th Gen 1335U (16GB, 512GB SSD) 15.6 inch FHD Anti Glare Thin and Light Laptop with Windows 11 Home Backlit Keyboard Fast Boot", "HP", "HP 15, Intel Core i5 13th Gen 1335U (16GB, 512GB SSD) 15.6 inch FHD Anti Glare Thin and Light Laptop with Windows 11 Home Backlit Keyboard Fast Boot", "exact", "a garment-like word deep in a spec title does not make it footwear");
T("Puma Men's Smashic Sneakers", "Puma", "Puma Men's Smashic Sneakers Black", "likely", "line name still found");
T("New Balance Men's 574 Sneakers", "New Balance", "New Balance 574 Sneakers For Men", "exact", "a three-digit model number is a model name");
{ const cl = C.cmpClosest(C.cmpIdentity(TREK, "ASIAN"), [{ title: "ASIAN Trekking Shoes For Men", brand: "ASIAN", price: 900, url: "https://x" }], 999);
  assert.equal(cl && cl.why, "no model name to compare", "closest row says why in plain words: " + JSON.stringify(cl)); n++; }

// ---- A12: every store failing is not "no match" ----
(async () => {
  const q = { title: "boAt Airdopes 141", brand: "boAt", site: "Amazon", price: 1199 }, down = async () => { throw new Error("offline"); };
  let r = await C.cmpFind(q, down, 1000); assert.ok(r.unreachable === true && r.failed.length === r.checked && r.checked > 0, JSON.stringify(r)); n++;
  r = await C.cmpFind(q, async u => { if (/flipkart/.test(u)) return { ok: true, text: async () => "x".repeat(200000) }; throw new Error("offline"); }, 2000); assert.ok(!("unreachable" in r) && r.failed.length, "one store answered: " + JSON.stringify(r)); n++;
  r = await C.cmpFind({ ...q, brand: "" }, down, 3000); assert.ok(!("unreachable" in r), "no store was asked"); n++;
  assert.deepEqual(bad, [], bad.join("\n"));
  console.log(`compare-release: ${n} passed, 0 failed`);
})().catch(e => { console.error(e.message); process.exit(1); });
