// Offer text below was read from real Amazon.in, Flipkart and Myntra product pages on 2026-11-25.
const assert = require("assert"), B = require("../../extension/bestprice.js");
let n = 0; const eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const LAPTOP = `+₹306 Protect Promise Fee\nBuy at ₹73,650\nApply offers for maximum savings\n₹73,650\nLowest price for you\nCoupons\n₹1,840 off\n#OnlyForYou: Exclusive Discount\nBank offers\nBest value for you\n₹5,500 off\nApply\nICICI\nCredit Card\n₹5,000 off\nApply\nFlipkart Axis\nCredit Card • Includes cashback`;
eq(B.bpFlipkart(80990, LAPTOP), { price: 73650, includes: ["Coupon: ₹1,840 off", "ICICI credit card: ₹5,500 off"], conditions: [], fee: "Plus ₹306 Protect Promise Fee" });
const SHOES = `Buy at ₹1,311\nApply offers for maximum savings\nCoupons\n₹160 off\nSave 10% extra on 50 item(s)\nBank offers\nBest value for you\n₹128 off\nApply\nICICI\nCredit Card\n₹128 off`;
eq([B.bpFlipkart(1599, SHOES).price, B.bpFlipkart(1599, SHOES).includes.length], [1311, 2]);
eq(B.bpFlipkart(1599, "Buy at ₹1,000\nBank offers\n₹5 off\nApply\nX\nCard").includes, [], "parts that do not add up are not named");
eq([B.bpFlipkart(1599, "Buy at ₹99"), B.bpFlipkart(1599, "Buy at ₹1,700"), B.bpFlipkart(1599, "")], [null, null, null], "a figure from something else on the page is refused");
const my = (min, more) => `BEST OFFERS \nBest Price: Rs. ${more}\nApplicable on: Orders above Rs. ${min} (only on first purchase)\nCoupon code: MYNTRA300\nCoupon Discount: Rs. 240 off (check cart for final savings)`;
eq(B.bpMyntra(1999, my(2499, 1759)), { price: 1759, includes: ["Coupon code MYNTRA300"], conditions: ["Order above ₹2,499: add ₹500 more", "First order only"], fee: "" });
eq(B.bpMyntra(325, my(150, 175)).conditions, ["Order above ₹150", "First order only"]);
eq([B.bpMyntra(325, "no offers"), B.bpMyntra(100, my(1, 175))], [null, null]);
eq(B.bpAmazon("Offers No Cost EMI Upto ₹6,616.20 EMI interest savings on select Credit Cards 4 offers Bank Offer Upto ₹1,647.35 discount on select Credit Cards Upto ₹1,647.35 discount on select Credit Cards 26 offers Cashback Upto ₹1,976.00 cashback as Amazon Pay Balance when you pay with Amazon Pay ICICI Bank Credit Cards").map(o => [o.label, o.amount]), [["Bank discount", 1647.35], ["Cashback", 1976]]);
eq(B.bpAmazon(""), []);
eq(B.bpFlipkart(999, "Buy at ₹998\nCoupons ₹50 off").includes, [], "a coupon that does not add up and no bank offer: no crash, no parts");
console.log(`bestprice: ${n} passed, 0 failed`);
