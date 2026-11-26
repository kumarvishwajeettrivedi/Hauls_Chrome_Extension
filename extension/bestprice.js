// Offer prices exactly as the store states them. We do not calculate our own: measured on live pages (2026-11-25) our combined figure agreed with the
// page on only 7 of 14 products (stacking rules differ per store and are not published), while the store's own figure needs no guessing.
// Flipkart states "Buy at ₹X", Myntra "Best Price: Rs. X" with its conditions, Amazon only ceilings ("Upto ₹X"). Pure text parsing; nothing is fetched.
const bpNum = s => parseFloat(String(s).replace(/,/g, "")) || 0;
const bpRs = n => "₹" + Math.round(n).toLocaleString("en-IN");
const bpSane = (offer, price) => offer > 0 && offer < price && offer >= price * 0.4; // a figure outside this belongs to something else on the page

// -> { price, includes: [text], conditions: [text], fee: text } | null
function bpFlipkart(price, text) {
  const t = String(text || ""), m = t.match(/Buy at ₹\s?([\d,]+)/), offer = m && bpNum(m[1]); if (!m || !bpSane(offer, price)) return null;
  const coupon = t.match(/Coupons\s+₹\s?([\d,]+) off/), bank = t.match(/Bank offers\s+(?:Best value for you\s+)?₹\s?([\d,]+) off\s+Apply\s+([^\n]{2,40})\n\s*([^\n]{3,60})/), c = coupon ? bpNum(coupon[1]) : 0, b = bank ? bpNum(bank[1]) : 0, off = price - offer;
  const parts = Math.abs(c + b - off) <= 1 ? [c && `Coupon: ${bpRs(c)} off`, b && `${bank[2].trim()} ${bank[3].split("•")[0].trim().toLowerCase()}: ${bpRs(b)} off`] : bank && Math.abs(b - off) <= 1 ? [`${bank[2].trim()} ${bank[3].split("•")[0].trim().toLowerCase()}: ${bpRs(b)} off`] : []; // name the parts only when they add up to the store's figure
  const fee = t.match(/\+\s?₹\s?([\d,]+)\s+([A-Za-z ]{3,30}Fee)/);
  return { price: offer, includes: parts.filter(Boolean), conditions: bank && parts.length && /cashback/i.test(bank[3]) ? ["Part may come back as cashback"] : [], fee: fee ? `Plus ${bpRs(bpNum(fee[1]))} ${fee[2].trim()}` : "" };
}
function bpMyntra(price, text) {
  const t = String(text || ""), m = t.match(/Best Price:\s*Rs\.?\s?([\d,]+)/i), offer = m && bpNum(m[1]); if (!m || !bpSane(offer, price)) return null;
  const block = t.slice(m.index).split(/(?=Best Price:)/i).filter(Boolean)[0], code = (block.match(/Coupon code:\s*([A-Z0-9]{3,24})/i) || [])[1], min = block.match(/Orders? above Rs\.?\s?([\d,]+)/i), need = min && bpNum(min[1]) > price ? bpNum(min[1]) - price : 0;
  return { price: offer, includes: code ? [`Coupon code ${code}`] : [], conditions: [min ? (need ? `Order above ${bpRs(bpNum(min[1]))}: add ${bpRs(need)} more` : `Order above ${bpRs(bpNum(min[1]))}`) : "", /first (purchase|order)/i.test(block) ? "First order only" : ""].filter(Boolean), fee: "" };
}
// Amazon: the offer cards state only a ceiling, and the card terms stack in ways the page does not spell out. Shown as ceilings, never subtracted.
function bpAmazon(text) {
  const t = String(text || "").replace(/\s+/g, " "), bank = t.match(/Bank Offer Upto ₹\s?([\d,]*\d(?:\.\d+)?) discount on ([^₹]*?Cards?)/i), cb = t.match(/Upto ₹\s?([\d,]*\d(?:\.\d+)?) cashback[^₹]*?pay with ([^₹]*?Cards?)/i);
  return [bank && { amount: bpNum(bank[1]), method: bank[2].trim(), label: "Bank discount" }, cb && { amount: bpNum(cb[1]), method: cb[2].trim(), label: "Cashback" }].filter(Boolean);
}
if (typeof module !== "undefined") module.exports = { bpFlipkart, bpMyntra, bpAmazon };
