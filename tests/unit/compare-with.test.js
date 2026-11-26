// With no model number, what follows "with" can be the whole difference between two products: never "Same product" when the two sides disagree there.
const assert = require("assert"), M = require("../../extension/match.js");
let n = 0; const v = (src, cand, brand = "Mamaearth") => { n++; return M.mtCompare(M.mtFacts(src, brand), { title: cand, brand }).verdict; };
const S = "Mamaearth Vitamin C Face Wash with Turmeric 250ml";
assert.notStrictEqual(v(S, "Mamaearth Vitamin C Face Wash with Niacinamide 250ml"), "exact", "another ingredient");
assert.notStrictEqual(v(S, "Mamaearth Vitamin C Face Wash 250ml"), "exact", "ingredient not stated");
assert.notStrictEqual(v("Mamaearth Vitamin C Face Wash 250ml", S), "exact", "ingredient only on the listing");
assert.strictEqual(v(S, S), "exact", "the same title stays the same product");
assert.strictEqual(v(S, "Mamaearth Vitamin C Face Wash with Turmeric and Saffron 250ml"), "exact", "extra copy after the same first ingredient");
assert.strictEqual(v("boAt Airdopes 141 with 48H Playback", "boAt Airdopes 141 with ENx Tech", "boAt"), "exact", "a model number settles it");
console.log(`compare-with: ${n} passed, 0 failed`);
