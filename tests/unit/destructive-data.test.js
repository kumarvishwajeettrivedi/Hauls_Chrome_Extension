// What each erasing / exporting action really does: the real background.js (and everything it imports) against a fake browser store and a fake backend. No browser, no network.
// Every case compares the WHOLE store before and after, so "what is erased" and "what survives" are both pinned exactly.
const vm = require("vm"), fs = require("fs"), path = require("path"), assert = require("assert");
const EXT = path.join(__dirname, "../../extension"), copy = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
const D = 864e5, NOW = Date.now(), KW = "amazon.in:B0WATCHED01", KS = "amazon.in:B0SEENONLY1";

async function boot(initial = {}, { session = {} } = {}) {
  const store = copy(initial), ses = copy(session), calls = [], routes = [], changed = [], opened = []; let onMsg = null;
  const area = (data, name) => ({
    async get(k) { if (k == null) return copy(data); const ks = typeof k === "string" ? [k] : Array.isArray(k) ? k : Object.keys(k), o = {}; for (const x of ks) if (data[x] !== undefined) o[x] = copy(data[x]); return o; },
    async set(o) { const ch = {}; for (const [k, v] of Object.entries(o)) { ch[k] = { oldValue: copy(data[k]), newValue: copy(v) }; data[k] = copy(v); } changed.forEach(f => f(ch, name)); },
    async remove(k) { const ch = {}; for (const x of [].concat(k)) if (x in data) { ch[x] = { oldValue: data[x] }; delete data[x]; } if (Object.keys(ch).length) changed.forEach(f => f(ch, name)); },
    async clear() { for (const k of Object.keys(data)) delete data[k]; }, async getBytesInUse() { return JSON.stringify(data).length; } });
  const ev = { addListener() {} };
  const chrome = { storage: { local: area(store, "local"), session: area(ses, "session"), onChanged: { addListener: f => changed.push(f) } },
    runtime: { id: "x", onMessage: { addListener: f => { onMsg = f; } }, onInstalled: ev, onStartup: ev, getURL: p => p, getManifest: () => ({ version: "0", content_scripts: [{ js: [] }] }), openOptionsPage() {}, setUninstallURL() {} },
    alarms: { create() {}, clear: async () => true, get: async () => ({}), onAlarm: ev }, notifications: { create: (i, o, cb) => cb && cb(i), getPermissionLevel: cb => cb("granted"), onClicked: ev, clear() {} },
    action: { onClicked: ev }, tabs: { sendMessage: async () => {}, create: o => opened.push(o) }, scripting: { getRegisteredContentScripts: async () => [] }, permissions: { contains: async () => false }, identity: { getRedirectURL: () => "https://x.chromiumapp.org/" }, windows: { onFocusChanged: ev } };
  const fetch = async (url, o = {}) => { const c = { path: String(url).replace("https://proj.supabase.co", ""), method: o.method || "GET", body: o.body ? JSON.parse(o.body) : undefined }; calls.push(c);
    for (const [re, h] of routes) if (re.test(c.path)) { const r = await h(c); return { ok: r.status < 400, status: r.status, json: async () => r.json, text: async () => JSON.stringify(r.json) }; }
    return { ok: true, status: 200, json: async () => (/ext_watchlist|ext_profiles/.test(c.path) ? [] : null), text: async () => "" }; };
  const sandbox = { chrome, fetch, console, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, setTimeout, clearTimeout, AbortController, AbortSignal, setInterval, clearInterval, navigator: {}, self: {} };
  const ctx = vm.createContext(sandbox), run = c => vm.runInContext(c, ctx);
  sandbox.importScripts = (...fs2) => { for (const f of fs2) vm.runInContext(f === "config.js" ? 'const HAULS_CONFIG = { SUPABASE_URL: "https://proj.supabase.co", SUPABASE_ANON_KEY: "anon", GOOGLE_CLIENT_ID: "" };' : fs.readFileSync(path.join(EXT, f), "utf8"), ctx, { filename: f }); };
  vm.runInContext(fs.readFileSync(path.join(EXT, "background.js"), "utf8"), ctx, { filename: "background.js" });
  await run("ready"); await tick(); calls.length = 0;
  const inCtx = o => run("(" + JSON.stringify(o) + ")"), OPTIONS = { id: "x", url: "chrome-extension://x/options.html", tab: { id: 2 } }, SHOP = { id: "x", tab: { id: 1 }, url: "https://www.amazon.in/dp/B0WATCHED01" };
  const send = (m, sender = OPTIONS) => new Promise(r => onMsg(inCtx(m), inCtx(sender), r));
  return { store, ses, calls, routes, run, send, SHOP, ctx, route: (re, h) => routes.unshift([re, h]) };
}
const tick = (ms = 25) => new Promise(r => setTimeout(r, ms));
const gate = () => { let open; const p = new Promise(r => { open = r; }); return { p, open }; };
const until = async (f, ms = 2000) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > ms) throw new Error("timeout waiting"); await tick(5); } };
const uploads = calls => calls.filter(c => c.method !== "GET" && /\/rest\/v1\//.test(c.path)).map(c => c.method + " " + c.path.split("?")[0].replace("/rest/v1", ""));

const ITEMS = { [KW]: { site: "Amazon", title: "Watched", url: "https://www.amazon.in/dp/B0WATCHED01", hist: [[NOW - 9 * D, 900], [NOW - D, 850]], wish: true, wishPrice: 900, target: 800, u: NOW - D },
  [KS]: { site: "Amazon", title: "Looked at", url: "https://www.amazon.in/dp/B0SEENONLY1", hist: [[NOW - D, 500]], wish: false, seenAt: NOW - D } };
const PLACES = [{ id: "p1", name: "Home", pin: "842001" }];
// what the person chose for this browser: survives every erase
const SETTINGS = { schemaVersion: 1, autoCompare: false, ahAuto: true, overlay: false, hiddenSites: ["www.flipkart.com"], knobY: 0.4, tourDone: true, t2opt: { Zepto: true }, flags: { disabled_stores: [] }, chartHealth: { stored: 2, reasons: {} } };
const PERSONAL = { items: ITEMS, pin: "842001", places: PLACES, range: "1Y", loc: { lat: 26.1, lon: 85.4, pin: "842001" }, lastPin: "842001", setStamps: { pin: 5, places: 6 } };
const SESSION = { access_token: "AT", refresh_token: "RT", expires_at: NOW + 36e5 * 24, signedInAt: NOW - D, lastActiveAt: NOW, user: { id: "u1", email: "a@b.co" } };
const ACCOUNT = { session: SESSION, localOwner: "u1", profile: { plan: "free", contribute: true, email_alerts: false }, plan: "free", lastPull: "2026-10-01T00:00:00Z", lastSync: 5, histCache: { [KW]: { t: 1, rows: [] } }, chartCache: { [KW]: { t: 1, rows: [] } },
  syncDropped: { n: 1, at: NOW }, waitlist: true, "vault:u1": { at: NOW, data: {} }, "vault:other": { at: NOW, data: { items: { "amazon.in:B0OTHERACC1": { hist: [[1, 2]], wish: true } } } },
  outbox: [{ t: "watch", id: "w1", key: KW, wish: true, u: NOW }, { t: "obs", id: "o1", key: KW, site: "Amazon", price: 850, at: NOW, src: "dom" }] };
const without = (o, ...keys) => Object.fromEntries(Object.entries(o).filter(([k]) => !keys.includes(k)));

const tests = [], t = (n, f) => tests.push([n, f]);

t("delete-data: erases the cloud data and signs out; the watchlist, history, pincode and places stay, byte for byte; only what pointed at the account goes; nothing is uploaded on the way out", async () => {
  const before = { ...SETTINGS, ...PERSONAL, ...ACCOUNT }, e = await boot(before);
  e.store.outbox = copy(ACCOUNT.outbox);
  assert.deepEqual(copy(await e.send({ type: "delete-data", gesture: true })), { ok: true }); await tick();
  assert.deepEqual(uploads(e.calls), ["POST /rpc/ext_delete_my_data"], "the erase is the only write the server gets: the queued watch and price are never sent");
  assert.ok(e.calls.some(c => /\/auth\/v1\/logout/.test(c.path)), "signed out of the server too");
  const gone = ["session", "localOwner", "profile", "plan", "lastPull", "lastSync", "histCache", "syncDropped", "waitlist", "vault:u1", "outbox"];
  const kept = Object.fromEntries(["pin", "range", "places"].filter(k => before[k] !== undefined).map(k => [k, 1])); // stamp 1: added to the next account, never over its own edits
  assert.deepEqual(e.store, { ...without(before, ...gone), setStamps: kept }, "exactly these keys are gone; the kept settings are marked to sync to the next account");
  for (const k of ["items", "pin", "places", "range", "loc"]) assert.deepEqual(e.store[k], before[k], k); assert.ok(e.calls.every(c => !/scope=local/.test(c.url || c.path || "")), "other devices are signed out too");
  assert.ok(e.store["vault:other"], "another account's put-away data is not this action's business");
});
t("delete-data: when the server refuses or is unreachable nothing on this device changes and you stay signed in", async () => {
  const before = { ...SETTINGS, ...PERSONAL, ...ACCOUNT }, e = await boot(before); e.route(/ext_delete_my_data/, () => ({ status: 500, json: { message: "boom" } }));
  const r = await e.send({ type: "delete-data", gesture: true }); await tick(); assert.equal(r.ok, false); assert.match(r.error, /boom/); assert.deepEqual(e.store, before);
});
t("delete-data signed out: refused, no request, nothing changes", async () => {
  const before = { ...SETTINGS, ...PERSONAL }, e = await boot(before); const r = await e.send({ type: "delete-data", gesture: true }); assert.equal(r.ok, false); assert.equal(e.calls.length, 0); assert.deepEqual(e.store, before);
});
t("delete-data waits for an upload already on its way, and nothing (sync, settings, a new heart) is uploaded while or after the server erases", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...ACCOUNT }), up = gate(), del = gate();
  e.route(/ext_watchlist\?on_conflict/, async () => { await up.p; return { status: 201, json: [] }; }); e.route(/ext_delete_my_data/, async () => { await del.p; return { status: 200, json: null }; });
  const flushing = e.run("flush()"); await until(() => e.calls.some(c => /on_conflict/.test(c.path)));
  const done = e.send({ type: "delete-data", gesture: true }); await tick();
  assert.ok(!e.calls.some(c => /ext_delete_my_data/.test(c.path)), "the erase is not sent while an upload is still in flight (it would land after it)");
  up.open(); await until(() => e.calls.some(c => /ext_delete_my_data/.test(c.path)));
  await e.send({ type: "wish", key: KS, on: true }); await e.run('chrome.storage.local.set({ pin: "560001" })'); await e.send({ type: "sync" }); await tick(); // during the erase
  del.open(); assert.equal((await done).ok, true); await flushing; await tick(60);
  const w = uploads(e.calls), at = w.indexOf("POST /rpc/ext_delete_my_data"); assert.deepEqual(w.slice(at + 1), [], "no write reaches the server after the erase request: " + w.join(" | "));
  assert.equal(e.store.session, undefined); assert.equal(e.store.outbox, undefined); assert.equal(e.store.pin, "560001"); assert.ok(e.store.items[KS].wish, "an edit made meanwhile stays on this device");
});
t("after delete-data the kept watchlist is plain device data: signing in again adds it to that account", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...ACCOUNT }); await e.send({ type: "delete-data", gesture: true }); await tick(); e.calls.length = 0;
  e.store.session = { ...SESSION }; await e.run("afterSignIn()"); await tick();
  const sent = e.calls.filter(c => /on_conflict/.test(c.path)).flatMap(c => c.body); assert.deepEqual(sent.map(r => r.product_key), [KW]); assert.equal(e.store.localOwner, "u1"); assert.deepEqual(Object.keys(e.store.items).sort(), [KS, KW].sort());
});

const LEFTOVERS = { outbox: ACCOUNT.outbox, usage: { month: "2026-10", keys: [KW] }, lookupPass: { uid: "u1", day: "2026-10-01" }, histCache: ACCOUNT.histCache, chartCache: ACCOUNT.chartCache, lastPull: "x", lastSync: 4, syncDropped: ACCOUNT.syncDropped, waitlist: true, authNotice: "revoked",
  "vault:u1": ACCOUNT["vault:u1"], "vault:other": ACCOUNT["vault:other"], "bak:v1": { t: NOW, items: ITEMS }, "cache:grocery": { "milk|842001": { v: 1, x: NOW + D } }, "cache:geo": { "842001": { v: 1, x: NOW + D } }, "cache:t2": { "Zepto|milk|842001": { v: [], x: NOW + D } }, ahDiag: { key: KW } };
t("erase-local: everything personal goes (watchlist, history, unsent changes, pincode, places, usage, caches, backups, every vault); the person's switches stay; the server is not contacted", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...LEFTOVERS }, { session: { nudge: { [KW]: { d: 1 } }, cmpCache: { "Amazon|watched": {} } } });
  await e.run('cache.set("grocery", "milk|842001", [1], 60000)');
  assert.deepEqual(copy(await e.send({ type: "erase-local", gesture: true })), { ok: true }); await tick();
  assert.deepEqual(e.store, SETTINGS); assert.deepEqual(e.ses, {}, "this browser session's lookups go too");
  assert.equal(await e.run('cache.get("grocery", "milk|842001")'), undefined, "not even from memory");
  assert.equal(e.calls.length, 0, "no request at all");
});
t("erase-local while signed in: refused (the account would only bring it back), nothing changes", async () => {
  const before = { ...SETTINGS, ...PERSONAL, ...ACCOUNT }, e = await boot(before); const r = await e.send({ type: "erase-local", gesture: true }); await tick();
  assert.deepEqual(copy(r), { ok: false, error: "signed-in" }); assert.deepEqual(e.store, before); assert.equal(e.calls.length, 0);
});
t("erase-local from a shop page is refused, even with a gesture", async () => {
  const before = { ...SETTINGS, ...PERSONAL }, e = await boot(before); const r = await e.send({ type: "erase-local", gesture: true }, e.SHOP); assert.equal(r.error, "rejected"); assert.deepEqual(e.store, before);
});
t("sign out and clear this device: the same wipe, and the switches stay", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...ACCOUNT, "bak:v1": { t: NOW, items: ITEMS }, "cache:grocery": LEFTOVERS["cache:grocery"] });
  assert.equal((await e.send({ type: "signout", clear: true, gesture: true })).ok, true); await tick();
  assert.deepEqual(e.store, SETTINGS);
});
t("plain sign-out still puts the account's data away (not on screen, not deleted)", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...without(ACCOUNT, "outbox") }); await e.send({ type: "signout", gesture: true }); await tick();
  assert.equal(e.store.items, undefined); assert.ok(e.store["vault:u1"].data.items[KW]); assert.deepEqual(e.store.hiddenSites, SETTINGS.hiddenSites);
});
t("export-data signed out: this device's watchlist and settings, no request, and no other account's put-away data", async () => {
  const before = { ...SETTINGS, ...PERSONAL, "vault:other": ACCOUNT["vault:other"] }, e = await boot(before); const r = copy(await e.send({ type: "export-data", gesture: true }));
  assert.equal(r.ok, true); assert.equal(r.data, null); assert.deepEqual(r.local, ITEMS); assert.deepEqual(r.settings, { pin: "842001", places: PLACES, range: "1Y", loc: PERSONAL.loc, hiddenSites: SETTINGS.hiddenSites });
  assert.ok(!JSON.stringify(r).includes("B0OTHERACC1")); assert.equal(e.calls.length, 0); assert.deepEqual(e.store, before, "exporting changes nothing");
});
t("export-data signed in: the account's data from the server plus this device's; a server failure is an error, not a half file", async () => {
  const e = await boot({ ...SETTINGS, ...PERSONAL, ...without(ACCOUNT, "outbox") }); e.route(/ext_export_my_data/, () => ({ status: 200, json: { watchlist: [1] } }));
  const r = copy(await e.send({ type: "export-data", gesture: true })); assert.deepEqual(r.data, { watchlist: [1] }); assert.deepEqual(r.local, ITEMS); assert.equal(r.settings.pin, "842001");
  e.route(/ext_export_my_data/, () => ({ status: 500, json: { message: "down" } })); assert.equal((await e.send({ type: "export-data", gesture: true })).ok, false);
});
t("no monthly limit: a signed-in person past 50 lookups still gets every product, nothing is counted, and the old pass message is gone", async () => {
  const usage = { month: new Date().toISOString().slice(0, 7), keys: Array.from({ length: 60 }, (_, i) => "amazon.in:FILL" + i) }, e = await boot({ ...SETTINGS, ...without(ACCOUNT, "outbox"), usage });
  const r = await e.send({ type: "seen", p: { key: "amazon.in:B0NEWPROD01", site: "Amazon", url: "https://www.amazon.in/dp/B0NEWPROD01", title: "Thing", image: null, price: 700, mrp: null, src: "dom" } }, e.SHOP);
  assert.ok(r.it && !("limited" in r) && !("usage" in r) && !r.error, JSON.stringify(r).slice(0, 120)); assert.deepEqual(e.store.usage, usage, "nothing counted");
  assert.equal((await e.send({ type: "pass" }, e.SHOP)).error, "rejected"); assert.equal(e.store.lookupPass, undefined);
});

(async () => { let ok = 0, bad = 0; for (const [n, f] of tests) { try { await f(); ok++; console.log("  ok   " + n); } catch (e) { bad++; console.log("  FAIL " + n + "\n       " + String(e.message).slice(0, 600)); } } console.log(`\ndestructive-data: ${ok} passed, ${bad} failed`); process.exit(bad ? 1 : 0); })();
