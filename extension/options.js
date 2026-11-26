//⁠​‌‌‌​‌‌​​‌‌​‌​​‌​‌‌‌​​‌‌​‌‌​‌​​​​‌‌‌​‌‌‌​‌‌​​​​‌​‌‌​‌​‌​​‌‌​​‌​‌​‌‌​​‌​‌​‌‌‌​‌​​​​‌‌‌​‌​​​‌‌​‌​‌​​‌‌​​​​​​‌‌​​​‌​‌‌​​​‌‌​​‌‌​‌​​​​‌‌​‌‌​​​‌‌​​​‌​​‌‌​​‌‌⁡
const $ = id => document.getElementById(id), ORIGINS = { origins: ["https://*/*"] };
$("logo").innerHTML = '<svg viewBox="0 0 1024 1024" aria-hidden="true"><circle cx="512" cy="512" r="480" fill="#0754F8"/><g transform="translate(197 197) scale(1.79)"><g transform="translate(16 16)" fill="#fff"><path d="M16 64 112 0v128h64L16 256Z"/><path d="m176 96 128-64v224l-128 64Z"/></g></g></svg>';
async function paint() { $("shopsw").checked = await chrome.permissions.contains(ORIGINS); await paintBrands(); }
$("shopsw").onchange = async () => { // permissions.request must be the first await: it needs this click (user gesture)
  if (!$("shopsw").checked) { await chrome.runtime.sendMessage({ type: "disableShopify" }); $("msg").textContent = "Turned off."; }
  else if (await chrome.permissions.request(ORIGINS)) { const r = await chrome.runtime.sendMessage({ type: "enableShopify" }); $("msg").textContent = r ? "On. Open a product on an independent store and click the HAULS tab on the right edge." : "Permission granted, but setup failed. Reload the extension."; }
  else $("msg").textContent = "Not turned on. You can try again any time.";
  paint(); };
// Brand websites ask for exactly the checked brand sites, not for the whole web.
const BRAND_ORIGINS = { origins: BRANDS.filter(b => b.search).map(b => "https://" + b.host + "/*") };
async function paintBrands() { const all = await chrome.permissions.contains(ORIGINS), on = all || await chrome.permissions.contains(BRAND_ORIGINS); $("brandsw").checked = on; $("brandsw").disabled = all; $("bnote").textContent = all ? "Included while Independent stores is on." : "140 brands, such as boAt, Noise and Mamaearth. Chrome asks first."; }
$("brandsw").onchange = async () => {
  if ($("brandsw").checked) $("bmsg").textContent = await chrome.permissions.request(BRAND_ORIGINS) ? "On. Their own websites are compared too." : "Not turned on.";
  else { await chrome.permissions.remove(BRAND_ORIGINS).catch(() => {}); $("bmsg").textContent = "Turned off."; }
  paintBrands(); };
paint();
// ---- the panel on shop pages: one switch for everywhere, and the sites it was hidden on (the gear in the panel)
const hostsOf = v => (Array.isArray(v) ? v.filter(h => typeof h === "string" && h) : []);
async function paintPanel() {
  const { overlay, hiddenSites } = await chrome.storage.local.get(["overlay", "hiddenSites"]), box = $("hidden"), hosts = hostsOf(hiddenSites); $("overlay").checked = overlay !== false; box.replaceChildren();
  if (!hosts.length) { const p = document.createElement("p"); p.className = "meta"; p.textContent = "No sites are hidden. To hide HAULS on one shop, press the gear in the HAULS panel and switch it off for that site."; box.append(p); }
  for (const h of hosts) { const row = document.createElement("div"), b = document.createElement("b"), x = document.createElement("button"); row.className = "srow"; b.textContent = h; b.style.cssText = "flex:1;overflow-wrap:anywhere"; x.className = "ghost"; x.textContent = "Show again"; x.setAttribute("aria-label", "Show HAULS again on " + h);
    x.onclick = async () => { await chrome.storage.local.set({ hiddenSites: hostsOf((await chrome.storage.local.get("hiddenSites")).hiddenSites).filter(s => s !== h) }); await paintPanel(); $("overlay").focus(); }; row.append(b, x); box.append(row); }
}
$("overlay").onchange = () => chrome.storage.local.set({ overlay: $("overlay").checked }); paintPanel();
chrome.storage.local.get("autoCompare").then(r => { $("autocmp").checked = r.autoCompare !== false; }); $("autocmp").onchange = () => chrome.storage.local.set({ autoCompare: $("autocmp").checked });
if (location.hash === "#s-stores") setTimeout(() => $("s-stores").scrollIntoView({ block: "start" }), 300);

// ---- grocery stores (tier 2): connect once, test, copy a sanitised report ----
// Origins must match T2.STORES in tier2.js (a unit test checks this).
const T2_ORIGINS = { Zepto: ["https://*.zepto.com/*"], Instamart: ["https://*.swiggy.com/*"], BigBasket: ["https://*.bigbasket.com/*"], JioMart: ["https://www.jiomart.com/*"], "Flipkart Minutes": ["https://*.flipkart.com/*"] };
const send = m => chrome.runtime.sendMessage({ ...m, gesture: true });
const storeTests = {}; // each store's last test, for the diagnostic report (never shown on the page)
async function paintStores() {
  const st = await send({ type: "t2-status" }) || {}, box = $("stores"); box.replaceChildren();
  for (const name of Object.keys(T2_ORIGINS)) {
    const row = document.createElement("div"), pill = document.createElement("span"), on = !!st[name]; row.className = "srow";
    const b = document.createElement("b"); b.textContent = name; pill.className = "pill" + (on ? " on" : ""); pill.textContent = on ? "Connected" : "Not connected"; row.append(b, pill);
    const btn = (label, cls, fn) => { const x = document.createElement("button"); x.textContent = label; if (cls) x.className = cls; x.onclick = fn; row.append(x); };
    if (!on) btn("Connect", "", async () => { // the permission prompt must open inside this click
      const ok = await chrome.permissions.request({ origins: T2_ORIGINS[name] }); if (!ok) { $("smsg").textContent = "Not allowed."; return; }
      const r = await send({ type: "t2-connect", store: name }); $("smsg").textContent = r && r.ok ? name + " connected." : "Couldn't connect " + name + ". Try again in a minute."; paintStores(); });
    else { btn("Test", "", async () => { $("smsg").textContent = "Testing " + name + "… it opens in a background tab and closes by itself.";
        const r = await send({ type: "t2-test", store: name }).catch(() => null); storeTests[name] = r && r.ok ? r.report : { failed: (r && r.message) || "no answer" };
        $("smsg").textContent = r && r.ok ? name + " answered. The details are in the diagnostic report, under Advanced." : name + " didn't answer. Open its website, check your delivery location there, then try again."; });
      btn("Disconnect", "ghost", async () => { await send({ type: "t2-disconnect", store: name }); $("smsg").textContent = name + " disconnected."; paintStores(); }); }
    box.append(row);
  }
}
paintStores();

// One delivery pincode for everything: it is set in the Grocery tab (or the header chip). Here it is only shown.
const showPin = pin => { $("pinval").textContent = pin || "not set"; };
chrome.storage.local.get("pin").then(v => showPin(v.pin)); chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.pin) showPin(ch.pin.newValue); });

// Is the background (service worker) the same build as this page? A stale one rejects the unknown message.
const PAGE_BUILD = "2026-11-26.r47";
chrome.runtime.sendMessage({ type: "t2-version" }).then(r => { const ok = r && r.build === PAGE_BUILD; $("ver").textContent = (ok ? "✓ " : "") + chrome.runtime.getManifest().version + (ok ? " up to date" : ""); $("ver").classList.toggle("on", !!ok); $("stale").hidden = !!ok; }).catch(() => { $("stale").hidden = false; });
$("reload").onclick = () => chrome.runtime.reload();


// ---- "Copy diagnostic report": what support needs, put together only on click. Amazon wording is read from a product tab the user already has open. Nothing is shown on the page.
async function amazonPage() {
  try {
    const tabs = (await chrome.tabs.query({ url: ["https://www.amazon.in/*"] })).filter(t => /\/(dp|gp\/product)\//.test(t.url || "")), tab = tabs.find(t => t.active) || tabs[0]; if (!tab) return null;
    const res = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: historyProbe });
    return { product: new URL(tab.url).pathname.slice(0, 60), frames: res.map(r => r.result).filter(Boolean) };
  } catch (e) { return { failed: String(e && e.message).slice(0, 100) }; }
}
$("diag").onclick = async () => {
  $("pmsg").textContent = "Putting the report together…";
  const page = await amazonPage(), { items, chartHealth, ahDiag, trk } = await chrome.storage.local.get(["items", "chartHealth", "ahDiag", "trk"]);
  // what HAULS has stored about Amazon products: codes, counts and times only (no titles, links or prices of your account)
  const rows = Object.entries(items || {}).filter(([k]) => /^amazon\.in:/.test(k)).map(([k, i]) => ({ key: k, points: (i.hist || []).length, first: i.hist && i.hist[0] ? new Date(i.hist[0][0]).toISOString() : null, ref: i.ref ? { days: i.ref.days, low: i.ref.low, high: i.ref.high, at: new Date(i.ref.at).toISOString() } : null, ahist: i.ahist ? { at: new Date(i.ahist.at || 0).toISOString(), ranges: Object.fromEntries(Object.entries(i.ahist.ranges || {}).map(([r, v]) => [r, { points: v.points.length, days: v.days }])) } : null, urg: i.urg ? i.urg.v.length : 0 }));
  const text = JSON.stringify({ kind: "hauls-diagnostic", build: PAGE_BUILD, version: chrome.runtime.getManifest().version, at: new Date().toISOString(), amazonPage: page || "no Amazon product tab open", chartHealth: chartHealth || null, lastFailedRead: ahDiag || null, priceChecks: (trk && trk.health) || null, storeTests, amazonItems: rows.slice(0, 40) }, null, 2);
  const hint = page ? "" : " To include Amazon's price history wording, open an Amazon.in product page first and copy again.";
  try { await navigator.clipboard.writeText(text); $("pmsg").textContent = "Diagnostic report copied." + hint; }
  catch { download("hauls-diagnostic-report.json", text); $("pmsg").textContent = "Couldn't copy, so the report was saved as a file." + hint; }
};

// ---- background price checks: per-store health + manual run
async function paintTrk() {
  const { trk, items, notifyBlocked } = await chrome.storage.local.get(["trk", "items", "notifyBlocked"]), box = $("trk"); box.replaceChildren();
  const watched = Object.entries(items || {}).filter(([k, i]) => i && (i.target || i.wish)).length, H = (trk && trk.health) || {};
  const head = document.createElement("p"); head.className = "meta"; head.textContent = `${watched} of 50 products tracked.` + (notifyBlocked === true ? " Chrome notifications are blocked, so alerts can't pop up. Allow them in your computer's settings." : ""); box.append(head);
  for (const [dom, name] of [["amazon.in", "Amazon"], ["flipkart.com", "Flipkart"], ["myntra.com", "Myntra"], ["reliancedigital.in", "Reliance Digital"], ["tatacliq.com", "Tata CLiQ"]]) {
    const h = H[dom], row = document.createElement("div"), b = document.createElement("b"), pill = document.createElement("span"); row.className = "srow"; b.textContent = name;
    const paused = trk && trk.pause && trk.pause[dom] > Date.now(), bad = h && h.fail > h.ok;
    pill.className = "pill" + (h && h.ok && !bad && !paused ? " on" : ""); pill.textContent = paused ? "Paused for now" : !h ? "Not checked yet" : bad ? "Having trouble" : "Working";
    row.append(b, pill); if (h && h.last) { const t = document.createElement("span"); t.className = "meta"; t.textContent = "Last checked " + new Date(h.last).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) + (h.starved ? ` · ${h.starved} skipped today (daily limit)` : ""); row.append(t); } // reason codes are for the diagnostic report, not the screen
    box.append(row);
  }
  paintHist();
}
// Amazon history card: the on/off switch is above; this is its health in one line.
async function paintHist() {
  const { chartHealth: C, flags, ahAuto } = await chrome.storage.local.get(["chartHealth", "flags", "ahAuto"]), off = ((flags && flags.disabled_features) || []).some(f => /^chart-/.test(f)), box = $("hstat"); box.replaceChildren();
  const pill = document.createElement("span"), t = document.createElement("span"), skipped = C ? Object.values(C.reasons || {}).reduce((n, v) => n + v, 0) : 0; pill.className = "pill" + (C && C.stored && !off ? " on" : ""); t.className = "meta";
  pill.textContent = off ? "Paused for now" : !C ? "Not read yet" : `${C.stored || 0} saved`;
  t.textContent = off ? "HAULS switched chart reading off for now." : !C ? (ahAuto === true ? "Open an Amazon product: it is read there." : "Turn the switch on, then open an Amazon product.") : `${skipped} skipped · last ${new Date(C.last).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`;
  box.append(pill, t);
}
$("trkrun").onclick = async () => { $("tmsg").textContent = "Checking…"; const r = await chrome.runtime.sendMessage({ type: "trk-run", gesture: true }).catch(() => null); $("tmsg").textContent = r && !r.error ? `Checked ${r.checked} item${r.checked === 1 ? "" : "s"}, ${r.recorded} new price${r.recorded === 1 ? "" : "s"}` + (r.failed ? `, ${r.failed} couldn't be read.` : ".") : "Couldn't run the check. Try again."; paintTrk(); };
// One test alert, used by the alerts card, the guide and the tour. A shown test ticks the guide's last step.
async function testAlert() {
  const say = t => { $("tmsg").textContent = $("startmsg").textContent = t; }, buttons = [$("testalert"), $("st3go")]; say("Sending…"); buttons.forEach(b => { b.disabled = true; });
  const r = await send({ type: "test-alert" }).catch(() => null); buttons.forEach(b => { b.disabled = false; });
  const mail = !r ? "" : r.email === "on" ? " Alert emails are on (this test doesn't send one)." : r.email === "off" ? " Alert emails are off." : r.email === "signed-out" ? " Sign in to get alert emails." : "";
  say(!r || !r.ok ? "Couldn't send a test alert. Try again." : r.level === "granted" ? "Test sent. Don't see it? Check Do Not Disturb or Focus, and Chrome's notification settings on your computer." + mail : "Notifications are off for Chrome. Turn them on for Chrome in your computer's notification settings, then try again." + mail);
  const sent = !!(r && r.ok && r.level === "granted"); if (sent) await chrome.storage.local.set({ testAlertOk: true }); return sent;
}
$("testalert").onclick = $("st3go").onclick = testAlert;
// Google sign-in, from here too: alerts need it. The background opens Google's own window, only on this press.
async function signIn() {
  const say = t => { $("signmsg").textContent = $("startmsg").textContent = t; }, buttons = [$("signin"), $("st2go")]; say("Opening Google sign-in…"); buttons.forEach(b => { b.disabled = true; });
  const r = await send({ type: "signin" }).catch(() => null); buttons.forEach(b => { b.disabled = false; });
  say(r && r.ok ? "Signed in." : r && /cancel/i.test(r.error || "") ? "Sign-in was cancelled." : "Couldn't sign in. Try again."); await Promise.all([paintData(), paintStart()]); return !!(r && r.ok);
}
$("signin").onclick = $("st2go").onclick = signIn;
const account = async () => (await send({ type: "account" }).catch(() => null)) || {};
$("cc").onclick = async () => { const ok = await chrome.runtime.sendMessage({ type: "invalidate", reason: "user-clear-cache", gesture: true }).then(r => !(r && r.error), () => false); $("pmsg").textContent = ok ? "Saved lookups cleared." : "Couldn't clear them. Try again."; };
paintTrk();

chrome.storage.local.get("ahAuto").then(r => { $("ahauto").checked = r.ahAuto === true; }); $("ahauto").onchange = () => chrome.storage.local.set({ ahAuto: $("ahauto").checked });

// ---- Get started card: history, sign-in, test alert. Each step ticks itself off.
async function paintStart() {
  const [S, a] = await Promise.all([chrome.storage.local.get(["ahAuto", "testAlertOk", "startHidden"]), account()]), done = [S.ahAuto === true, a.signedIn === true, S.testAlertOk === true], n = done.filter(Boolean).length;
  done.forEach((d, i) => $("st" + (i + 1)).classList.toggle("done", d)); $("startcount").textContent = `${n} of 3`; $("startbar").style.width = Math.round(n / 3 * 100) + "%"; $("start").hidden = S.startHidden === true || n === 3;
  $("st2go").hidden = a.signedIn === true || a.configured === false; $("st2text").textContent = a.signedIn ? "You're signed in." : a.configured === false ? "Sign-in isn't available in this version of HAULS." : "Alerts need a Google sign-in. Press the button and choose your Google account.";
}
$("starthide").onclick = async () => { await chrome.storage.local.set({ startHidden: true }); paintStart(); };
$("st1go").onclick = () => { $("s-history").scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => $("ahauto").focus(), 300); };
paintStart(); paintHist();
chrome.storage.onChanged.addListener((ch, area) => { if (area !== "local") return; if (ch.ahAuto) $("ahauto").checked = ch.ahAuto.newValue === true; if (ch.ahAuto || ch.startHidden || ch.testAlertOk || ch.localOwner || ch.profile) paintStart(); if (ch.overlay || ch.hiddenSites) paintPanel(); if (ch.chartHealth || ch.ahAuto || ch.flags) paintHist(); if (ch.trk || ch.items || ch.profile) paintTrk(); if (ch.syncDropped || ch.localOwner || ch.profile || ch.authNotice) paintData(); });

// ---- Guided tour: a spotlight walks through the three sections that matter (starts by itself on a fresh install, or from "Take the tour")
const TOUR = [
  { el: "s-history", title: "Turn on Amazon history", text: "One switch gives you real Amazon price history.", act: ["Turn it on", async () => { await chrome.storage.local.set({ ahAuto: true }); return true; }] },
  { el: "s-signin", title: "Sign in for alerts", text: "Saving a product and setting a price alert need a Google sign-in. Press the button and choose your Google account. You can also sign in from the account button in the HAULS panel.", act: ["Sign in", signIn, () => !$("signin").hidden] },
  { el: "s-test", title: "Send a test alert", text: "Check that notifications reach you. When you open a product, HAULS also compares its price on other shops; you can switch that off under More stores. Then open a product on Amazon.in, Flipkart or Myntra and click the HAULS tab on the right edge.", act: ["Send test alert", testAlert] },
];
function startTour(i = 0) {
  document.querySelectorAll(".tour-dim,.tour-spot,.tour-tip,.tour-hand").forEach(e => e.remove());
  const dim = document.createElement("div"), spot = document.createElement("div"), tip = document.createElement("div"), hand = document.createElement("div"); dim.className = "tour-dim"; spot.className = "tour-spot"; tip.className = "tour-tip"; hand.className = "tour-hand"; hand.setAttribute("aria-hidden", "true"); hand.append($("ic-pointer").content.cloneNode(true)); tip.setAttribute("role", "dialog"); tip.setAttribute("aria-label", "Settings tour");
  document.body.append(dim, spot, tip, hand);
  const end = () => { [dim, spot, tip, hand].forEach(e => e.remove()); removeEventListener("resize", place); removeEventListener("scroll", place, true); removeEventListener("keydown", key); chrome.storage.local.set({ tourDone: true }); }, key = e => { if (e.key === "Escape") end(); };
  function place() {
    const st = TOUR[i], t = $(st.el).getBoundingClientRect(), pad = 6; Object.assign(spot.style, { left: t.left - pad + "px", top: t.top - pad + "px", width: t.width + 2 * pad + "px", height: t.height + 2 * pad + "px" });
    const below = t.bottom + 16 + 190 < innerHeight, top = below ? t.bottom + 14 : Math.max(10, t.top - 14 - tip.offsetHeight), left = Math.max(12, Math.min(innerWidth - tip.offsetWidth - 12, t.left)); Object.assign(tip.style, { top: top + "px", left: left + "px" });
    Object.assign(hand.style, { left: Math.min(innerWidth - 40, t.right - 44) + "px", top: (below ? t.bottom - 10 : t.top - 36) + "px" });
  }
  let seq = 0;
  function show() {
    const my = ++seq, st = TOUR[i]; $(st.el).scrollIntoView({ block: "center", behavior: "smooth" }); tip.classList.add("hide"); hand.style.opacity = "0";
    const dots = document.createElement("div"), h = document.createElement("h3"), p = document.createElement("p"), acts = document.createElement("div"); dots.className = "dots"; TOUR.forEach((_, k) => { const d = document.createElement("i"); if (k === i) d.className = "on"; dots.append(d); }); h.textContent = `${i + 1}. ${st.title}`; p.textContent = st.text; acts.className = "acts";
    const mk = (label, cls, fn) => { const b = document.createElement("button"); b.textContent = label; if (cls) b.className = cls; b.onclick = fn; acts.append(b); return b; };
    mk("Skip", "skip", end); if (!st.act[2] || st.act[2]()) mk(st.act[0], "ghost", async e => { const b = e.currentTarget; b.disabled = true; if (await st.act[1]()) b.textContent = "Done ✓"; else b.disabled = false; place(); }); // no Back button: four buttons in the tip made the action wrap onto two lines
    mk(i === TOUR.length - 1 ? "Done" : "Next", "", () => { if (i === TOUR.length - 1) end(); else { i++; show(); } });
    setTimeout(() => { if (my !== seq) return; tip.replaceChildren(dots, h, p, acts); place(); }, tip.childElementCount ? 380 : 0); // let the old text fade before the new text appears
    setTimeout(() => { if (my === seq) place(); }, 600); setTimeout(() => { if (my !== seq) return; place(); tip.classList.remove("hide"); hand.style.opacity = "1"; }, 1100); // the spotlight settles first, then the words fade in
  }
  addEventListener("resize", place); addEventListener("scroll", place, true); addEventListener("keydown", key); dim.onclick = end; show();
}
$("tour").onclick = () => startTour();
// ---- the agreement comes first: until it is given the extension reads and sends nothing, and only this card shows
const welcome = new URLSearchParams(location.search).get("welcome") === "1";
async function paintConsent() { const { consent } = await chrome.storage.local.get("consent"); $("consent").hidden = !!consent; document.body.classList.toggle("noconsent", !consent); $("tour").hidden = !consent; return !!consent; }
$("agree").onclick = async () => { await chrome.storage.local.set({ consent: { v: 1, at: Date.now() } }); await paintConsent(); if (welcome) setTimeout(() => startTour(), 300); };
$("later").onclick = () => { $("consentmsg").textContent = "HAULS stays off. Open this page again from the toolbar button whenever you are ready."; };
chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.consent) paintConsent(); });
paintConsent().then(ok => { if (ok && welcome) setTimeout(() => startTour(), 700); });
// ---- Your data: the export file is made here (an extension page: guard.js refuses export-data from a shop page), and changes the server refused are said plainly
function download(name, text) { const u = URL.createObjectURL(new Blob([text], { type: "application/json" })), l = document.createElement("a"); l.href = u; l.download = name; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
const saveFile = r => download("hauls-my-data.json", JSON.stringify({ exportedAt: new Date().toISOString(), account: r.data, localWatchlist: r.local, localSettings: r.settings }, null, 2));
async function paintData() {
  const a = await account(), n = a.dropped || 0, signed = a.signedIn === true;
  $("export").hidden = false; $("erase").hidden = signed; $("delcloud").hidden = !signed; $("dropbox").hidden = !(n > 0); $("dropmsg").textContent = `${n} change${n === 1 ? "" : "s"} could not be saved to your account.`;
  $("datasub").textContent = "Your watchlist, price history, pincode and saved places are stored in this browser." + (signed ? " Your watchlist and settings also sync to your account. Deleting your cloud data keeps the copy in this browser." : "");
  $("signin").hidden = signed || a.configured === false; const u = a.user || {};
  $("signsub").textContent = signed ? `Signed in as ${u.email || u.name || "your Google account"}. Tap the heart on a product to watch its price.` : a.configured === false ? "Sign-in isn't available in this version of HAULS, so alerts can't be set." : "Saving a product and setting a price alert need a Google sign-in.";
}
$("export").onclick = async () => { $("exmsg").textContent = "Exporting…"; const r = await send({ type: "export-data" }).catch(() => null); if (r && r.ok) { saveFile(r); $("exmsg").textContent = "Downloaded."; } else $("exmsg").textContent = "Couldn't export. Try again."; };
$("droptry").onclick = async () => { $("droptry").disabled = true; await send({ type: "sync" }).catch(() => null); $("droptry").disabled = false; paintData(); };
paintData();
// Erasing actions are confirmed here, on an extension page: the panel on a shop page only opens this tab (options.html#delete or #signout-clear) and guard.js refuses the messages from anywhere else.
const CF = { // key -> heading, what happens (one paragraph each), button, message, said when done
  delete: ["Delete your cloud data?", ["Erased from our servers: your watchlist and price alerts, synced settings (pincode and saved places), prices and charts you shared, the record of alert emails, your profile (name, mobile number, email choice) and your Android waitlist entry.", "Your sign-in record (your Google name, email address and photo link) stays with our sign-in service.", "On this device your watchlist, price history, pincode and saved places stay, and alerts already set keep working here. You are signed out. Whoever signs in on this browser next gets this watchlist and these settings added to their account.", "This can't be undone."], "Delete my cloud data", { type: "delete-data" }, "Cloud data deleted. You're signed out. Your watchlist is still on this device."],
  erase: ["Erase data on this device?", ["Erased from this browser: your watchlist, price history, price alerts, pincode, saved places, saved search results, and anything kept for accounts that signed out here.", "Your HAULS switches on this page stay. Nothing on our servers changes.", "This can't be undone. Export a copy first if you may need it."], "Erase data", { type: "erase-local" }, "Erased. This browser no longer holds your HAULS data."],
  export: ["Export your data?", ["Saves a file to this computer with the watchlist, price history, pincode and saved places in this browser, and your account data if you are signed in."], "Export", { type: "export-data" }, "Downloaded."],
  "signout-clear": ["Sign out and clear this device?", ["Signs you out and erases from this browser: your watchlist, price history, price alerts, pincode, saved places, saved search results, and anything kept for other accounts.", "Your HAULS switches stay. Your cloud data stays."], "Sign out and clear", { type: "signout", clear: true }, "Done. You're signed out and this device is cleared."] };
function confirmCard(key) {
  if (!Object.hasOwn(CF, key)) return; const c = CF[key]; // the key can come from the address bar
  $("confirm").hidden = false; $("cfh").textContent = c[0]; $("cfp").replaceChildren(...c[1].map(t => Object.assign(document.createElement("p"), { textContent: t }))); $("cfgo").textContent = c[2]; $("cfmsg").textContent = "";
  $("cfgo").hidden = $("cfno").hidden = false; $("cfgo").disabled = $("cfno").disabled = false;
  const close = () => { history.replaceState(null, "", location.pathname + location.search); };
  $("cfno").onclick = () => { close(); $("confirm").hidden = true; };
  $("cfgo").onclick = async () => { $("cfgo").disabled = $("cfno").disabled = true; $("cfmsg").textContent = "Working…"; const r = await send(c[3]).catch(() => null);
    if (r && r.ok) { if (c[3].type === "export-data") saveFile(r); $("cfmsg").textContent = c[4]; $("cfgo").hidden = $("cfno").hidden = true; close(); paintData(); paintStart(); } else { $("cfmsg").textContent = "Couldn't do that. Try again."; $("cfgo").disabled = $("cfno").disabled = false; } };
  $("confirm").scrollIntoView({ block: "start" }); $("cfno").focus({ preventScroll: true }); // the safe choice has the focus
}
$("erase").onclick = () => confirmCard("erase"); $("delcloud").onclick = () => confirmCard("delete");
confirmCard(location.hash.slice(1));
