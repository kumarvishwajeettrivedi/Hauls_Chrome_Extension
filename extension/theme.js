// Design tokens + component CSS + UI strings. Everything visual lives here; content.js only builds structure.⁠​‌‌‌​‌‌​​‌‌​‌​​‌​‌‌‌​​‌‌​‌‌​‌​​​​‌‌‌​‌‌‌​‌‌​​​​‌​‌‌​‌​‌​​‌‌​​‌​‌​‌‌​​‌​‌​‌‌‌​‌​​​​‌‌‌​‌​​‌‌​​​‌‌​‌‌​​​‌‌​​‌‌‌​​​​​‌‌​​​‌​‌‌​​​‌​​​‌‌​‌‌‌​​‌‌​‌‌‌​​‌‌​‌​​⁡
const TT = {
  brand: { Blinkit: "#F8CB46", Zepto: "#7B3FE4", Instamart: "#FC8019", BigBasket: "#84C225", Amazon: "#FF9900", Flipkart: "#2874F0", Myntra: "#FF3F6C", Ajio: "#2C4152", Croma: "#12D8B0", "Reliance Digital": "#E42529", Reliance: "#E42529" },
  s: { // strings (swap this object to localise)
    brand: "HAULS", sub: "Don't buy blind", open: "Open HAULS", close: "Close",
    tabs: { product: "This product", grocery: "Grocery", traps: "Watchlist" },
    low: "Lowest", avg: "Average", high: "Highest", why: "Why?", set: "Set alert", update: "Update", saved: "Saved", limit: "You can track up to 50 products. Remove one to add another.",
    alertLabel: "Alert me below", elsewhere: "Compare elsewhere", howWeKnow: "How we know this", trust: "No ads. No sponsored ranking. No data sold.",
    search: "Search", pin: "Pincode", find: "Find the cheapest", locate: "Use my location", cheapest: "Cheapest", ownSite: "Search on their own site",
    emptyProduct: "Open a product page to see its price history here.", emptyTraps: "Nothing saved yet. Tap the heart on a product to add it here.", signinSave: "Sign in with Google to save this to your watchlist and get alerts.", signinShort: "Sign in to save this.", notNow: "Not now", google: "Continue with Google", signedOutNote: "Signed out. Sign in again with the same account within 30 days to get your watchlist and alerts back.", kept: "This device keeps your watchlist, plus up to 30 other products you viewed, for 30 days. Sign in again with the same account to get them back.", signOutKeeps: "Signing out keeps your watchlist, plus up to 30 other products you viewed, on this device for 30 days. Sign in again with the same account within that time to get them back.", signIn: "Sign in", wish: "Add to watchlist", wished: "On your watchlist", join: "Join the Android waitlist", joinSignIn: "Sign in to join the Android waitlist", joinFail: "Couldn't join. Try again.", joined: "You're on the list",
    history0: "History starts now. Revisit this page to build the trend.", signals: "Review signals", dealStrength: "Deal strength",
  },
  css: `
  /* Tokens. Type: 12 meta, 13 body, 15 titles, 20 headlines, 28 the price. Weights: 500 body, 600 emphasis, 700 titles and actions, 800 price and wordmark only.
     Space: 4 8 12 16 24. Radius: 8 inside a card, 14 cards, 20 sheets, pill for controls. Lines: --line separates, --line-2 outlines a control (3:1).
     Shadows: none by default; --e-ink is the sticker look, kept for the price and the verdict only; --e-float for things above the page. */
  :host{all:initial;color-scheme:only light;
    --bg:#fff;--surface:#fff;--chip:#F4F4F7;--blue:#0754F8;--blue-dk:#0643C9;--wash:#EEF3FF;--ink:#131316;--ink-2:#545459;--ink-3:#666672;--ring:#131316;--on-ink:#fff;
    --mint:#19E68C;--mint-soft:#E2FBF0;--yellow:#FFD93D;--yellow-soft:#FFF0B3;--red:#B4232A;--red-soft:#FFEDEB;--green:#096B3E;--amber:#8A4B00;--olive:#775E00;
    --line:#E3E3EA;--line-2:#8E8E99;
    --t1:12px;--t2:13px;--t3:15px;--t4:20px;--t5:28px;
    --s1:4px;--s2:8px;--s3:12px;--s4:16px;--s5:24px;
    --r-s:8px;--r-m:14px;--r-l:20px;--r-pill:99px;
    --e-ink:3px 3px 0 var(--ink);--e-float:0 8px 28px rgba(19,19,22,.18);
    --f:"Be Vietnam Pro","Inter","SF Pro Text",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    --ease:cubic-bezier(.2,.8,.2,1);--pop:cubic-bezier(.3,1.4,.5,1);--panel-w:380px}
  *{box-sizing:border-box}
  .w{font:500 var(--t2)/1.4 var(--f);color:var(--ink);-webkit-font-smoothing:antialiased}.num{font-variant-numeric:tabular-nums}
  button,input{font-family:inherit}b{font-weight:700}
  svg{width:18px;height:18px;flex:none}
  header,.wl{--ring:#fff}
  :focus-visible{outline:3px solid var(--ring);outline-offset:2px}
  /* knob: draggable notch with the HAULS mark, grip dots and a price-change pill */
  .knob{all:unset;box-sizing:border-box;position:fixed;right:0;top:38%;z-index:2147483646;cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;background:var(--surface);color:var(--ink);border:1.5px solid var(--ink);border-right:0;border-radius:var(--r-m) 0 0 var(--r-m);box-shadow:var(--e-float);
    width:max-content;max-width:calc(100vw - 8px);min-width:0;padding:6px;display:flex;flex-direction:column;align-items:center;gap:var(--s1);transition:transform .2s var(--ease),right .3s var(--ease),box-shadow .2s}
  .knob:hover{transform:translateX(-3px)}.knob:active{cursor:grabbing}.knob.drag{transition:none;box-shadow:0 12px 32px rgba(19,19,22,.3);transform:translateX(-4px) scale(1.04)}
  .krow{display:flex;align-items:center;gap:3px}
  .grip{flex:none;width:5px;height:16px;background:radial-gradient(circle,var(--ink-3) 1.7px,transparent 1.9px) 0 0/5px 5.4px;opacity:.85}
  .mark{flex:none;width:30px;height:30px;display:block}.mark svg{width:100%;height:100%;display:block}
  .delta{display:inline-flex;align-items:center;justify-content:center;gap:2px;font-size:var(--t1);max-width:100%;font-weight:700;line-height:1;padding:4px 7px;border-radius:var(--r-pill);background:var(--mint);color:var(--ink);white-space:nowrap}.delta.up{background:var(--yellow)}.delta:empty{display:none}
  .open .knob{right:var(--panel-w)}
  /* panel */
  .panel{position:fixed;top:0;right:0;height:100vh;width:var(--panel-w);z-index:2147483647;background:var(--bg);box-shadow:var(--e-float);transform:translateX(104%);visibility:hidden;
    transition:transform .3s var(--ease),visibility 0s linear .3s;display:flex;flex-direction:column;overflow:hidden;overflow:clip}/* clip: nothing can scroll the frame itself, only main */
  .open .panel{transform:none;visibility:visible;transition-delay:0s}
  /* header */
  header{background:var(--blue);color:#fff;padding:var(--s4) var(--s4) var(--s3);flex:none}
  .hd{display:flex;justify-content:space-between;align-items:center;gap:var(--s2)}
  .brand{display:flex;align-items:center;gap:10px}.logo{width:28px;height:28px;flex:none;border-radius:50%;box-shadow:0 0 0 2px #fff}.logo svg{width:100%;height:100%;display:block}
  h1{margin:0;font-size:var(--t4);font-weight:800;letter-spacing:-.01em;line-height:1.1}.sub{white-space:nowrap;font-size:var(--t1);font-weight:500;line-height:1.35}
  .hd>div:first-child{min-width:0;flex:1 1 0;overflow:hidden;padding:4px 0 4px 3px;margin:-4px 0 -4px -3px}/* room for the logo's ring so overflow:hidden does not shave it */
  .hd .brand,.hd .brand>div{min-width:0}.hd h1,.hd .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hd .r{display:flex;align-items:center;gap:6px;flex:none}
  .pinchip,.x{all:unset;box-sizing:border-box;color:var(--ink);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;border-radius:var(--r-pill);background:var(--surface);border:1px solid var(--line-2);font-size:var(--t1);font-weight:700;transition:background .15s,transform .12s}
  .x{width:32px;flex:none}.pinchip{white-space:nowrap;padding:0 10px;gap:var(--s1)}.pinchip svg{width:14px;height:14px}
  .x:hover,.pinchip:hover{background:var(--chip)}.x:active,.pinchip:active{transform:scale(.95)}
  .hd .x,.hd .pinchip{background:var(--blue-dk);border-color:transparent;color:#fff}.hd .x:hover,.hd .pinchip:hover{background:#05379F}
  .x.danger{color:var(--red);border-color:transparent}.x.danger:hover{background:var(--red-soft)}
  .tabs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin-top:var(--s3);background:var(--blue-dk);border-radius:var(--r-pill);padding:var(--s1)}
  .tabs i{position:absolute;top:4px;bottom:4px;left:4px;width:calc((100% - 8px)/3);background:var(--ink);border-radius:var(--r-pill);transform:translateX(calc(var(--i,0)*100%));transition:transform .25s var(--ease)}
  .tabs button{all:unset;position:relative;cursor:pointer;text-align:center;white-space:nowrap;min-height:34px;line-height:34px;font-size:var(--t2);font-weight:600;color:#fff;border-radius:var(--r-pill)}
  .tabs button[aria-selected=true]{color:var(--on-ink);font-weight:700}.tabs .beta{display:inline-block;margin-left:2px;padding:0 6px;line-height:16px;font-size:var(--t1);font-weight:600;background:var(--yellow);color:var(--ink);border-radius:var(--r-pill);vertical-align:1px}
  /* the scrolling body: one column, 16 between blocks */
  main{flex:1;min-height:0;grid-auto-rows:max-content;overflow:auto;padding:var(--s4) var(--s4) var(--s5);display:grid;gap:var(--s4);align-content:start;grid-template-columns:minmax(0,1fr);scrollbar-width:thin;overscroll-behavior:contain}
  main>*{animation:up .22s var(--ease) both;animation-delay:calc(var(--n,0)*20ms)}
  @keyframes up{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
  .empty{color:var(--ink-2);margin:0;font-size:var(--t3);line-height:1.45}.meta{font-size:var(--t1);color:var(--ink-2)}.meta:empty{display:none}
  .meta.bad{color:var(--red);flex-basis:100%}.meta.strong{font-weight:600;color:var(--ink);margin:0}.meta.old{color:var(--amber);font-weight:600}
  .lbl{margin:0 0 var(--s2);font-size:var(--t1);font-weight:700;line-height:1.35}
  /* price: the sticker is the one playful thing on the screen */
  .pgroup{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3)}.pgroup .hero{flex:1 0 100%}.pgroup .sub2{margin:0}
  .pgroup>div:empty,.pgroup>p:empty{display:none}
  .hero{display:flex;align-items:flex-end;justify-content:space-between;gap:var(--s3)}
  .st-wrap{display:flex;flex-direction:column-reverse;align-items:flex-start;gap:var(--s2);min-width:0}
  .price{display:inline-block;background:var(--surface);border:2px solid var(--ink);border-radius:var(--r-m);padding:8px 14px;font-size:var(--t5);font-weight:800;line-height:1.1;letter-spacing:-.02em;box-shadow:var(--e-ink);transform:rotate(-1.5deg);animation:stick .35s var(--pop) both}
  @keyframes stick{from{opacity:0;transform:rotate(-1.5deg) scale(.94)}to{opacity:1;transform:rotate(-1.5deg) scale(1)}}
  .tag{background:var(--mint);color:var(--ink);border-radius:var(--r-pill);padding:2px 10px;font-size:var(--t1);font-weight:700;white-space:nowrap}.tag.y{background:var(--yellow)}
  .heart{all:unset;box-sizing:border-box;cursor:pointer;flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--surface);border:1.5px solid var(--line-2);position:relative;transition:transform .12s,background .2s,border-color .2s}
  .heart svg{width:20px;height:20px}.heart:hover{border-color:var(--ink)}.heart:active{transform:scale(.94)}.heart.on{background:var(--mint);border-color:var(--ink)}.heart.on svg{fill:currentColor;animation:pop .3s var(--pop)}
  @keyframes pop{0%{transform:scale(.7)}100%{transform:scale(1)}}
  .sub2{margin-top:6px;font-size:var(--t1);color:var(--ink-2)}.mrp{text-decoration:line-through;color:var(--ink-2);margin-left:8px}
  .chg-pill{display:inline-flex;align-items:center;gap:4px;font-size:var(--t1);font-weight:600;padding:3px 10px;border-radius:var(--r-pill);background:var(--mint-soft);color:var(--ink)}.chg-pill.up{background:var(--yellow-soft)}
  /* verdict: the answer, filled and outlined in ink */
  .vcard{display:flex;align-items:center;gap:var(--s3);border:1.5px solid var(--line);border-radius:var(--r-m);padding:var(--s3) var(--s4);background:var(--chip);color:var(--ink)}
  .vcard.buy{background:var(--mint)}.vcard.wait{background:var(--yellow)}
  .vw{font-size:var(--t4);font-weight:700}.vl{flex:1;font-size:var(--t2);font-weight:600;line-height:1.4}
  .buynow{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3)}.buynow>*{margin:0}.buynow>:empty,.buynow>[hidden],.bn-body>:empty{display:none}
  .buynow .vcard{flex-direction:column;align-items:flex-start;gap:var(--s1);position:relative;border:2px solid var(--ink);box-shadow:var(--e-ink);padding:14px var(--s4)}
  .buynow .vw{line-height:1.25;letter-spacing:-.01em;padding-right:48px}.buynow .vl{flex:none;font-size:var(--t3);padding-right:48px}.vbasis,.vmeta{font-size:var(--t1);font-weight:500}.buynow .vcard .info{position:absolute;top:10px;right:10px}
  .info{all:unset;box-sizing:border-box;cursor:pointer;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.7);border:1px solid var(--ink);position:relative;transition:transform .12s,background .15s}.info:hover{background:#fff}.info:active{transform:scale(.92)}
  .itip{position:absolute;right:0;top:calc(100% + 8px);width:220px;padding:8px 12px;border-radius:var(--r-s);background:var(--ink);color:#fff;font-size:var(--t1);font-weight:500;line-height:1.4;text-align:left;opacity:0;pointer-events:none;transform:translateY(4px);transition:opacity .12s,transform .12s;z-index:5;box-shadow:var(--e-float)}.info:hover .itip,.info:focus-visible .itip{opacity:1;transform:none}
  .vcard.early{gap:var(--s2)}
  .eb{display:grid;grid-template-columns:1fr auto;gap:4px 8px;align-self:stretch;font-size:var(--t1);font-weight:600}.eb>i{grid-column:1/-1;height:6px;border-radius:var(--r-pill);background:var(--line);overflow:hidden}.eb>i>i{display:block;height:100%;background:var(--ink);border-radius:var(--r-pill)}
  .row2{display:flex;align-items:center;gap:10px;flex-wrap:wrap}label.row2{align-items:flex-start;flex-wrap:nowrap;min-height:24px}.row2 input[type=checkbox]{margin:0;flex:none;width:18px;height:18px;accent-color:var(--ink)}.row2 input[type=checkbox]+span{flex:1;min-width:0;line-height:1.4}.row2 input:disabled+span{color:var(--ink-2)}
  /* alert box */
  .trapbox{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-m);padding:var(--s3) var(--s4) var(--s4);color:var(--ink)}
  .trapbox .lbl{display:flex;align-items:center;gap:6px;font-size:var(--t3)}.trapbox svg{width:16px;height:16px}
  .trapbox .meta{margin:0 0 var(--s3)}.trapbox .meta:last-child{margin:0}.trapbox .stp-row{gap:var(--s2)}.trapbox .stp{min-width:150px}.trapbox .stp-msg+.meta{margin:var(--s2) 0 0}
  /* buttons: filled ink = the main action, outlined = the rest */
  .btn{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 20px;border-radius:var(--r-pill);background:var(--ink);color:#fff;border:1px solid var(--ink);font-size:var(--t2);font-weight:700;text-align:center;transition:background .15s,transform .12s;position:relative}
  .btn:hover{background:#2E2E35}.btn:active{transform:scale(.98)}.btn.full{display:flex;width:100%}.btn svg{width:16px;height:16px}.btn:disabled{cursor:default}
  .btn.ghost{background:var(--surface);color:var(--ink);border-color:var(--line-2);min-height:40px;padding:0 16px;font-weight:600}.btn.ghost:hover{background:var(--chip);border-color:var(--ink)}
  .btn.ghost.danger{color:var(--red);border-color:var(--red)}.btn.ghost.danger:hover{background:var(--red-soft)}
  .btn.sm{flex:none;width:auto;min-height:34px;padding:0 12px;font-size:var(--t1);gap:var(--s1)}.btn.sm svg{width:14px;height:14px}
  .btn.ok{background:var(--mint);color:var(--ink)}.btn .ck{width:16px;height:16px}.btn .ck path{stroke-dasharray:24;stroke-dashoffset:24;animation:tick .3s var(--ease) .05s forwards}@keyframes tick{to{stroke-dashoffset:0}}
  .rp{position:absolute;inset:0;border-radius:inherit;border:2px solid var(--mint);pointer-events:none;animation:rp .6s var(--ease) forwards}@keyframes rp{from{opacity:.9;transform:scale(1)}to{opacity:0;transform:scale(1.2)}}
  .link-btn{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;align-self:center;font-size:var(--t1);font-weight:600;text-decoration:underline;text-underline-offset:3px;padding:8px 4px;min-height:32px}.link-btn.danger{color:var(--red)}
  /* inputs */
  .field{display:flex;gap:var(--s2);align-items:center}.field .pi{flex:1 1 auto;min-width:0}.field .btn.sm{min-height:44px}
  .pi{flex:1;min-width:0;display:flex;align-items:center;gap:var(--s2);height:44px;padding:0 6px 0 14px;background:var(--surface);color:var(--ink);border:1px solid var(--line-2);border-radius:var(--r-pill);transition:border-color .15s,box-shadow .15s}
  .pi input{all:unset;flex:1;min-width:0;font-size:var(--t3);font-weight:600;font-variant-numeric:tabular-nums}.pi input::placeholder{color:var(--ink-3);font-weight:500}.pi svg{width:16px;height:16px;color:var(--ink-2)}
  .mini{font:inherit;font-weight:600;min-height:40px;padding:0 14px;border:1px solid var(--line-2);border-radius:var(--r-pill);background:var(--surface);color:var(--ink);min-width:0;flex:1 1 120px}.mini.pin{flex:0 0 96px}
  .pgo{flex:none;width:32px;height:32px;padding:0;border-radius:50%;border:0;display:grid;place-items:center;background:var(--chip);color:var(--ink-3);cursor:pointer;font:inherit}.pgo svg{width:16px;height:16px}
  .pgo.dirty{background:var(--mint);color:var(--ink);animation:pgopulse 1.6s ease-out infinite}.pgo.bad{opacity:.4;cursor:not-allowed}.pgo.done{background:var(--mint);color:var(--ink)}
  @keyframes pgopulse{0%{box-shadow:0 0 0 0 rgba(25,230,140,.7)}100%{box-shadow:0 0 0 8px rgba(25,230,140,0)}}
  /* alert price stepper */
  .stp-row{display:flex;align-items:center;gap:var(--s3);flex-wrap:wrap}.stp{position:relative;flex:1;min-width:190px}
  .stp-box{display:flex;align-items:center;gap:6px;background:var(--surface);color:var(--ink);border:1px solid var(--line-2);border-radius:var(--r-pill);padding:3px;transition:border-color .15s,box-shadow .15s}
  .stp.bad .stp-box{border-color:var(--red)}
  .stp-b{all:unset;flex:none;width:36px;height:36px;border-radius:50%;background:var(--chip);color:var(--ink);display:grid;place-items:center;cursor:pointer;transition:transform .1s,background .15s;touch-action:none;user-select:none}
  .stp-b:hover{background:var(--line)}.stp-b:active{transform:scale(.92);background:var(--mint)}.stp-b svg{width:18px;height:18px}
  .stp-in{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;font-size:var(--t3);font-weight:700;font-variant-numeric:tabular-nums}.stp-in input{all:unset;width:100%;min-width:0;text-align:left;font-weight:700;font-size:var(--t3)}
  .stp-msg{margin-top:var(--s2);font-size:var(--t1);font-weight:600;background:var(--yellow-soft);border-radius:var(--r-s);padding:6px 10px}.stp-msg:empty{display:none}
  .trap-line .stp-msg{flex-basis:100%;margin:0}
  .stp-tick{position:absolute;right:6px;top:-18px;display:inline-flex;align-items:center;gap:3px;font-size:var(--t1);font-weight:700;color:var(--green);opacity:0;transform:translateY(4px);transition:opacity .25s var(--ease),transform .25s var(--ease);pointer-events:none}.stp-tick svg{width:13px;height:13px}.stp-tick.on{opacity:1;transform:none}
  /* segmented control (how soon, chart range) */
  .seg{display:flex;gap:2px;background:var(--chip);border-radius:var(--r-pill);padding:3px}
  .seg button{all:unset;flex:1;text-align:center;min-height:32px;line-height:32px;font-size:var(--t1);font-weight:600;color:var(--ink-2);border-radius:var(--r-pill);cursor:pointer;transition:background .2s,color .2s}.seg button:hover{color:var(--ink)}.seg button[aria-pressed=true]{background:var(--ink);color:var(--on-ink);font-weight:700}
  .seg button.beyond{color:var(--ink-3);font-weight:500}.seg button[aria-pressed=true].beyond{color:var(--on-ink)}
  .seg button:focus-visible{outline:3px solid var(--ring);outline-offset:1px}
  .bn-q{margin:0 0 -4px;font-size:var(--t1);font-weight:700}
  /* low / high + history chart */
  .hgroup{display:grid;gap:var(--s2)}.hgroup>*{margin:0}
  .chips3{display:grid;grid-template-columns:repeat(2,1fr);gap:var(--s2)}.chips3[hidden],.scan:empty{display:none}
  .chip3{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-m);padding:var(--s2) var(--s4) 10px}
  .chip3 small{display:flex;align-items:center;gap:var(--s1);font-size:var(--t1);font-weight:600;color:var(--ink-2)}.chip3 small svg{width:12px;height:12px}
  .chip3 b{font-size:var(--t3);font-weight:700}
  .chip3 em.dlt{display:block;font-style:normal;font-size:var(--t1);font-weight:600;color:var(--ink-2)}.chip3 em.dlt.good{color:var(--green)}.chip3 em.dlt.bad{color:var(--red)}
  .chip3.flash{animation:chg .7s var(--ease)}@keyframes chg{0%{background:var(--yellow-soft)}100%{background:var(--surface)}}
  .chartbox{position:relative;background:var(--wash);border-radius:var(--r-m);padding:var(--s3) var(--s4) var(--s2)}
  .chartbox .lbl{margin:0;color:var(--ink-2)}.chartbox .meta{margin:var(--s2) 0 var(--s1)}
  .cw{position:relative;padding:12px 0}.cw svg{width:100%;height:auto;aspect-ratio:300/90;display:block;overflow:visible;touch-action:pan-y}/* the plot keeps the viewBox shape so it spans the card; the high and low labels sit above and below it, never over the line */
  .yl{position:absolute;left:0;font-size:var(--t1);font-weight:600;color:var(--ink-2);line-height:16px;pointer-events:none}.yl.t{top:0}.yl.b{bottom:0}.bandc .yl{left:auto;right:0}
  .xl{display:flex;justify-content:space-between;font-size:var(--t1);font-weight:500;color:var(--ink-2);margin-top:var(--s1);padding-top:var(--s1);border-top:1px solid #D8E1F5}
  .tip{position:absolute;top:0;transform:translateX(-50%);background:var(--ink);color:#fff;font-size:var(--t1);font-weight:600;padding:3px 8px;border-radius:var(--r-pill);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .12s}.cw:hover .tip,.cw.touch .tip,.cw:focus .tip,.cw.keys .tip{opacity:1}
  .cw:focus-visible{outline:3px solid var(--ring);outline-offset:2px;border-radius:var(--r-s)}
  .ln{stroke-dasharray:1;stroke-dashoffset:1;animation:draw .8s var(--ease) .15s forwards}@keyframes draw{to{stroke-dashoffset:0}}
  .quiet-chart{display:grid;gap:var(--s2);justify-items:start;padding:var(--s2) 0}.quiet-chart .meta{margin:0}
  .readctl{display:flex;flex-wrap:wrap;gap:var(--s1) var(--s3);align-items:center}.readctl .meta{flex-basis:100%}
  .refbar{padding:8px 4px 0}.rb-track{position:relative;height:12px;border-radius:var(--r-pill);background:var(--mint)}.rb-dot{position:absolute;top:-3px;width:18px;height:18px;border-radius:50%;background:var(--ink);border:3px solid var(--surface)}.rb-lab{display:flex;justify-content:space-between;margin-top:8px;font-weight:700;font-size:var(--t2)}.refbar .meta{margin:8px 0 0}
  /* price score and details: one quiet card under the chart */
  .buynow.bn-more{border:1px solid var(--line);border-radius:var(--r-m);padding:var(--s4) var(--s4) var(--s1)}.buynow.bn-more:not(:has(.bn-body>*)){border:0;padding:0}
  .bn-body{display:grid;gap:var(--s3)}.bn-body.busy{pointer-events:none}.bn-body.fresh{animation:up .25s var(--ease)}.buynow .trust{justify-self:center}
  .insight{padding:10px var(--s3);border-radius:var(--r-s);background:var(--wash);color:var(--ink)}.insight.bad{background:var(--red-soft)}.insight.good{background:var(--mint-soft)}.insight p{margin:var(--s1) 0 0;font-size:var(--t1);line-height:1.45}
  .in-h{display:flex;align-items:center;gap:6px var(--s2);flex-wrap:wrap}.in-h svg{width:18px;height:18px;flex:none}.in-h b{font-size:var(--t3);font-weight:700;line-height:1.3}.insight.bad .in-h b,.insight.bad .in-h svg{color:var(--red)}.in-pill{font-size:var(--t1);font-weight:600;padding:1px 8px;border-radius:var(--r-pill);background:var(--surface);color:var(--ink);white-space:nowrap}
  .bn-row{display:flex;justify-content:center}.bn-g{flex:none}.bn-lg{display:flex;gap:var(--s3);justify-content:center;font-size:var(--t1);color:var(--ink-2);margin-top:var(--s1)}.bn-lg span::before{content:"";display:inline-block;width:8px;height:8px;margin-right:4px;border-radius:2px;background:#E5484D}.bn-lg .good::before{background:#19B968}
  .gauge{width:120px;flex:none}.gauge svg{display:block;width:120px;height:70px}.gnum{text-align:center;font-weight:700;font-size:var(--t4);line-height:1;margin-top:-4px}.gnum small{display:block;font-size:var(--t1);font-weight:600;color:var(--ink-3);margin-top:2px}
  .bn-g .gnum small{font-weight:700}.bn-g.mirage .gnum small{color:var(--red)}.bn-g.meh .gnum small{color:var(--amber)}.bn-g.fair .gnum small{color:var(--olive)}.bn-g.real .gnum small{color:var(--green)}
  .scan .meta{margin:6px 0}.scan-r{display:grid;grid-template-columns:1fr auto auto;gap:10px;padding:var(--s2) 0;border-top:1px solid var(--line);font-size:var(--t2);align-items:center}.scan-r b{min-width:42px;text-align:right}.scan-r.bad span:first-child{color:var(--red);font-weight:700}
  .scan summary{display:flex;align-items:center;justify-content:space-between;min-height:40px;border-top:1px solid var(--line);font-size:var(--t1);font-weight:700;cursor:pointer;list-style:none}.scan summary::-webkit-details-marker{display:none}.scan summary::after{content:"+";font-size:var(--t4);font-weight:500}.scan details[open] summary::after{content:"−"}
  .skel{height:56px;border-radius:var(--r-s);margin-top:var(--s2);background:var(--chip);animation:skel 1.2s ease-in-out infinite}@keyframes skel{50%{opacity:.45}}
  .sk{height:var(--h,16px);border-radius:var(--r-m);background:linear-gradient(90deg,var(--chip) 25%,var(--line) 50%,var(--chip) 75%);background-size:200% 100%;animation:sh 1.2s linear infinite}@keyframes sh{to{background-position:-200% 0}}
  /* section cards: offers, compare */
  .cmpcard,.bpcard{border:1px solid var(--line);border-radius:var(--r-m);padding:var(--s4);background:var(--surface)}
  .cmpcard>.lbl,.bpcard>.lbl{font-size:var(--t3)}
  .bpcard{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s2)}.bpcard p{margin:0}
  .bp-top{display:flex;align-items:baseline;gap:var(--s2);flex-wrap:wrap}.bp-top b{font-size:var(--t4);line-height:1.2}.bp-top span{font-size:var(--t2);color:var(--ink-2)}.bp-pay{font-size:var(--t1);color:var(--ink-2)}.bp-how{font-size:var(--t2);font-weight:700}
  .bp-verdict{padding:10px var(--s3);border-radius:var(--r-s);background:var(--wash);font-size:var(--t2);font-weight:600;line-height:1.4}.bp-verdict.bad{background:var(--red-soft);color:#8F1D22}.bp-verdict.good{background:var(--mint-soft)}
  .bp-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:var(--s2) 0;border-top:1px solid var(--line);font-size:var(--t2)}.bp-r b{white-space:nowrap}.bp-r small{grid-column:1/-1;font-size:var(--t1);color:var(--ink-2)}.bp-r small:empty{display:none}
  .cmp .meta{margin:var(--s2) 0 0}.cmp>.btn.ghost,.cmp>.meta+.btn,.offers>.meta+.btn{margin-top:var(--s2)}
  .cmp-sub{margin:var(--s4) 0 var(--s2);font-size:var(--t1);font-weight:700}
  .stores{display:flex;flex-wrap:wrap;gap:var(--s2)}
  .store,.more{all:unset;box-sizing:border-box;cursor:pointer;flex:none;display:inline-flex;align-items:center;gap:var(--s2);min-height:32px;padding:0 12px;border-radius:var(--r-pill);background:var(--surface);border:1px solid var(--line-2);font-size:var(--t1);font-weight:600;color:var(--ink);text-decoration:none;transition:background .15s,border-color .15s}
  .store:hover,.more:hover{border-color:var(--ink);background:var(--chip)}
  .store i{width:8px;height:8px;border-radius:50%;background:var(--c,#999)}.more{background:var(--chip)}
  .cmp-r{all:unset;box-sizing:border-box;display:grid;gap:2px 10px;align-items:baseline;width:100%;padding:10px var(--s3);margin-top:6px;border:1px solid var(--line);border-radius:var(--r-s);background:var(--surface);font-size:var(--t2);color:var(--ink)}a.cmp-r{cursor:pointer}a.cmp-r:hover{border-color:var(--ink)}.cmp-r small{grid-column:1/-1;font-size:var(--t1);color:var(--ink-3)}
  .chk{display:inline-flex;align-items:center;gap:3px;font-size:var(--t1);padding:2px 7px;border-radius:var(--r-pill);background:var(--chip);color:var(--ink)}.chk svg{width:12px;height:12px}.chk.y{color:var(--green)}.chk.u{color:var(--ink-3)}.chk.n{color:var(--amber)}.cmp-r.low .chk{background:#fff}
  .cmp-r.near{grid-template-columns:minmax(0,1fr) auto;border-style:dashed;border-color:var(--line-2)}.cmp-r.near small{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .cmp-r.near .tag{grid-column:1/-1;justify-self:start;max-width:100%;white-space:normal;padding:2px 9px;background:var(--wash);color:var(--ink-2);font-weight:600;line-height:1.35;overflow-wrap:anywhere}/* .tag is also the price tag: here the reason is a plain capsule on its own line */
  /* sellers */
  .offers>.btn{margin:0}.offers>.lbl{margin:0 0 var(--s1)}.off-save{margin:0 0 var(--s1);font-weight:700;color:var(--green)}
  .off-r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:auto 1fr auto;gap:2px 10px;width:100%;padding:10px var(--s4);margin-top:var(--s2);border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface);font-size:var(--t2);align-items:center}.off-r:not(:has(.rdot)){grid-template-columns:1fr auto}a.off-r{cursor:pointer;color:var(--ink)}a.off-r:hover{border-color:var(--ink)}.off-r .on{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.off-r small{grid-column:1/-1;font-size:var(--t1);color:var(--ink-3)}.off-r.low{background:var(--mint-soft);border:1.5px solid var(--green)}.off-r.low small{color:var(--ink-2)}.off-r.dim{border-style:dashed}.offers>.meta{margin:var(--s2) 0 0}
  .rdot{width:12px;height:12px;border-radius:50%;border:3px solid var(--c);display:inline-block;flex:none;background:var(--surface)}
  /* compact rows: impulse, reviews, seller */
  .rowcard{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:var(--s3) var(--s3) var(--s3) var(--s4);border:1px solid var(--line);border-radius:var(--r-m);background:var(--surface);cursor:pointer;transition:border-color .15s}.rowcard:hover{border-color:var(--ink)}
  .rc-mid{flex:1;min-width:0;display:grid;gap:2px}.rowcard .lbl{margin:0;font-weight:600;color:var(--ink-2)}.rc-head{font-size:var(--t3);font-weight:700;line-height:1.3}.rc-sub{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.chev{flex:none;width:18px;height:18px;color:var(--ink-2)}.rev-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.rev.good .rev-h b{color:var(--green)}.rev.bad .rev-h b{color:var(--red)}.rev.mixed .rev-h b{color:var(--olive)}.rev-h .rev-avg{font-size:var(--t2);font-weight:700}
  .s-line{display:flex;align-items:center;gap:6px;min-width:0}.s-mid{min-width:0;display:grid;gap:var(--s1)}.sname{font-weight:700;font-size:var(--t3);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}.skind{display:inline-block;justify-self:start;white-space:nowrap;font-size:var(--t1);font-weight:600;padding:1px 8px;border-radius:var(--r-pill);background:var(--chip)}.seller.good .skind{background:var(--mint-soft)}.seller.watch .skind{background:var(--yellow-soft)}
  .s-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}.schip{display:inline-flex;align-items:center;gap:var(--s1);font-size:var(--t1);font-weight:600;padding:2px 8px;border-radius:var(--r-pill);background:var(--chip)}.schip svg{width:13px;height:13px}.schip.ok{color:var(--green)}.schip.warn{color:var(--amber)}.bpcard .schip.warn{background:var(--yellow-soft);color:var(--ink)}
  .seller .s-chips{gap:2px 10px}.seller .schip{background:none;padding:0}
  /* Impulse Check has its own colour: the one card that is about pressure, not price */
  .impulse,.impulse.steady{background:#FFEADD;border-color:transparent;color:var(--ink)}.impulse.restarted,.impulse.repeated{background:#FFC4A3}.impulse .lbl,.impulse .imp-head,.impulse .meta,.impulse .chev{color:var(--ink)!important}
  /* grocery */
  .gbox{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s2);min-width:0}.gbox>:empty,.gbox>[hidden]{display:none}.gbox .meta{margin:0}.gbox .btn.full{margin:0}.gbox .btn.sm{justify-self:start}
  .srow{display:grid;gap:var(--s2)}
  .places{display:flex;flex-wrap:wrap;gap:var(--s2);margin:0;align-items:center}.places .cp{flex:none}.gbox .places>.link-btn{padding:0 var(--s2)}.places .pform{margin:0}.places .meta.bad{flex-basis:100%}
  .pform,.prow{display:flex;gap:var(--s2);align-items:center;flex-wrap:wrap;width:100%;margin:2px 0}
  .chipsrow{display:flex;gap:var(--s2);overflow-x:auto;padding:2px;scrollbar-width:none}.chipsrow::-webkit-scrollbar{display:none}
  .cp{box-sizing:border-box;flex:none;font:600 var(--t1)/1 var(--f);min-height:32px;padding:0 12px;border-radius:var(--r-pill);border:1px solid var(--line-2);background:var(--surface);color:var(--ink);cursor:pointer;transition:background .15s}
  .cp[aria-pressed="true"]{background:var(--ink);border-color:var(--ink);color:#fff}.cp.add{background:var(--yellow);color:var(--ink)}.cp.del{color:var(--red)}
  .plc{display:inline-flex;align-items:stretch}.plc .cp{border-top-right-radius:0;border-bottom-right-radius:0}.cp-x{box-sizing:border-box;width:32px;min-height:32px;border:1px solid var(--line-2);border-left:0;border-radius:0 99px 99px 0;background:var(--surface);color:var(--red);display:grid;place-items:center;cursor:pointer;padding:0}.cp-x:hover{background:var(--red-soft)}.cp-x svg{width:12px;height:12px}
  .gout{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3);margin-top:var(--s1)}.gout .meta,.gout .empty,.gout .lbl{margin:0;overflow-wrap:anywhere}.gout .lbl+.stores{margin-top:var(--s2)}
  .ggrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:var(--s2)}
  .card{display:flex;flex-direction:column;gap:var(--s1);background:var(--surface);border:1px solid var(--line);border-radius:var(--r-m);overflow:hidden;color:inherit;text-decoration:none;padding:0 0 var(--s2);transition:border-color .15s}a.card[href]:hover{border-color:var(--ink)}
  .card.best{border:2px solid var(--green)}.card.so .ph img{filter:grayscale(1);opacity:.55}
  .card>*{flex:none}.ph{position:relative;aspect-ratio:4/3;background:#fff;display:grid;place-items:center;border-bottom:1px solid var(--line)}.ph img{width:100%;height:100%;object-fit:contain;padding:8px}
  .cb{position:absolute;left:6px;top:6px;font-style:normal;font-size:var(--t1);font-weight:700;background:var(--mint);color:var(--ink);border-radius:var(--r-pill);padding:2px 8px}.cb.v{background:var(--yellow)}
  .pk{margin:var(--s1) 10px 0;font-size:var(--t1);color:var(--ink-2)}.nm{margin:0 10px;font-size:var(--t1);font-weight:600;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.7em}
  .pr{margin:0 10px;display:flex;align-items:center;justify-content:space-between;gap:6px}.pr b{font-size:var(--t3)}.pr s{font-size:var(--t1);color:var(--ink-2);margin-left:6px}
  .pl{margin:0 10px;color:var(--ink-2);font-size:var(--t1)}
  .lg{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;overflow:hidden;background:var(--c,#fff);box-shadow:0 0 0 1px var(--line);font-size:var(--t1);font-weight:700;color:var(--ink)}.lg img{width:100%;height:100%;object-fit:cover;display:block}.lg.off{filter:grayscale(1);opacity:.55}
  .view{margin:auto 10px 0;padding-top:var(--s1);display:flex;justify-content:center;align-items:center;gap:var(--s1);min-height:24px;font-size:var(--t1);font-weight:700;color:var(--blue)}.view svg{width:12px;height:12px}.view.off{color:var(--ink-2)}
  .nodel{display:flex;align-items:center;gap:var(--s2);padding:10px var(--s3);border-radius:var(--r-m);background:var(--chip);font-size:var(--t1);color:var(--ink-2)}
  /* watchlist */
  .sc{flex:none;width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:var(--c,#999);font-size:var(--t1);font-weight:700;color:var(--ink)}
  .wlist{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3)}.wrow{min-width:0;border:1px solid var(--line);border-radius:var(--r-m);padding:var(--s3) var(--s3) var(--s3) var(--s4);background:var(--surface)}
  .wtop{display:flex;gap:var(--s3);align-items:center}.wtop img{width:52px;height:52px;object-fit:contain;border-radius:var(--r-s);background:var(--chip);border:1px solid var(--line);flex:none}
  .wtop .t{flex:1;min-width:0}.wtop .t a{color:inherit;font-weight:600;text-decoration:none;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wtop .p{font-size:var(--t4);font-weight:700;line-height:1.35}
  .chg{font-size:var(--t1);font-weight:600;margin-left:var(--s2);padding:1px 8px;border-radius:var(--r-pill);background:var(--mint-soft);color:var(--ink);vertical-align:3px}.chg.up{background:var(--yellow-soft)}
  .trap-line{display:flex;flex-wrap:wrap;align-items:center;gap:var(--s2) var(--s3);margin-top:var(--s3);padding-top:var(--s3);border-top:1px solid var(--line);min-width:0}.trap-line .tl{font-size:var(--t1);font-weight:600;color:var(--ink-2)}.trap-line .stp{flex:1;min-width:0}
  .wrow .meta.al{margin:var(--s2) 0 0}.al-rm{display:flex;align-items:center;justify-content:space-between;gap:var(--s2);margin-top:var(--s1)}.al-rm .meta{flex:1}.al-rm .link-btn{flex:none}
  .hit{display:inline-block;margin:var(--s2) 0 0;font-size:var(--t1);font-weight:700;background:var(--mint-soft);color:var(--ink);border-radius:var(--r-s);padding:4px 10px}
  .wl{border-radius:var(--r-m);padding:var(--s4);color:#fff;background:var(--ink)}.wl b{display:block;font-size:var(--t3);margin-bottom:var(--s1)}.wl .btn{display:flex;width:max-content;max-width:100%;background:var(--mint);border-color:var(--mint);color:var(--ink);margin-top:var(--s3)}.wl .wlm{margin:var(--s2) 0 0;font-size:var(--t1);font-weight:600}.wlm:empty{display:none}
  .quiet{display:grid;gap:var(--s1);padding:var(--s3) var(--s4);border-radius:var(--r-m);background:var(--chip)}.quiet.warn{background:var(--yellow-soft)}
  label.row2.site-on{min-height:44px;align-items:center;font-weight:700}
  .undo{flex:none;margin:0 var(--s4) var(--s3);display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 8px 6px 16px;background:var(--ink);color:#fff;border-radius:var(--r-pill);font-size:var(--t2);font-weight:600;box-shadow:var(--e-float)}.undo button{all:unset;box-sizing:border-box;cursor:pointer;font-weight:700;color:var(--mint);padding:8px 12px;border-radius:var(--r-pill);text-decoration:underline}.undo button:focus-visible{outline:3px solid #fff}
  /* detail sheet */
  .scrim{position:absolute;inset:0;background:rgba(19,19,22,.45);opacity:0;pointer-events:none;transition:opacity .25s}.sheetopen .scrim{opacity:1;pointer-events:auto}
  .sheet{position:absolute;left:0;right:0;bottom:0;max-height:78%;overflow:auto;overscroll-behavior:contain;background:var(--bg);border-radius:var(--r-l) var(--r-l) 0 0;padding:var(--s4);transform:translateY(105%);transition:transform .3s var(--ease);display:grid;grid-template-columns:minmax(0,1fr);gap:var(--s3);align-content:start}
  .sheetopen .sheet{transform:none;box-shadow:var(--e-float)}.sheet-h{display:flex;align-items:center;justify-content:space-between;gap:var(--s3)}.sheet h4{margin:0;font-size:var(--t3);font-weight:700}.sheet p{margin:0;line-height:1.45}.sheet ul{margin:0;padding-left:18px;color:var(--ink-2);line-height:1.45}.sheet li{margin:6px 0}.sheet li:first-child{margin-top:0}
  .sheet .note{padding:10px var(--s3);border-radius:var(--r-s);background:var(--chip)}.sheet .note b{display:block;margin-bottom:2px}.sheet .link-btn{justify-self:center}
  @media (max-width:600px){
    .x.cl{display:inline-flex}.hd .brand h1,.hd .brand .sub{display:none}
    .knob{border-radius:var(--r-l) 0 0 var(--r-l);min-width:48px}.open .knob{right:0;opacity:0;pointer-events:none}
    .panel{top:auto;bottom:0;left:0;right:0;width:100%;height:78dvh;border-radius:var(--r-l) var(--r-l) 0 0;transform:translateY(104%)}.open .panel{transform:none}
    header{padding-top:20px;position:relative}header::before{content:"";position:absolute;top:8px;left:50%;width:36px;height:4px;margin-left:-18px;border-radius:2px;background:rgba(255,255,255,.55)}
    main{padding-bottom:calc(var(--s5) + env(safe-area-inset-bottom))}.sheet{padding-bottom:calc(var(--s4) + env(safe-area-inset-bottom))}.pi input{font-size:16px}
    .x,.pinchip,.info,.heart,.pgo{min-width:44px;min-height:44px}.x{width:44px;height:44px}.pinchip{padding:0 14px}.tabs button{min-height:44px;line-height:44px}.store,.more,.btn,.btn.ghost,.btn.sm,.seg button,.link-btn,.stp-b{min-height:44px}.stp-b{width:44px;height:44px}.seg button{line-height:44px}.pi{height:48px}.pi input{min-height:44px}.chip3{min-height:44px}.wtop .t a{padding:13px 0;margin:-13px 0}
  }
  @media (min-width:601px){.wtop .t a{padding:3px 0}}
  /* focus */
  .w button:focus-visible,.w a:focus-visible,.w summary:focus-visible{outline:3px solid var(--ring);outline-offset:2px}.w header button:focus-visible{outline-color:#fff}
  .w input,.w input:focus,.w input:focus-visible{outline:none;box-shadow:none}.w input[type=checkbox]:focus-visible{outline:3px solid var(--ring);outline-offset:2px}.pi:focus-within,.stp-box:focus-within{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink)}.w .mini:focus-visible{border-color:var(--ink);box-shadow:0 0 0 2px var(--ink)}
  .w .panel:focus,.w .panel:focus-visible,.w .sheet h4:focus-visible{outline:none}/* the panel and the sheet title take focus only so a screen reader starts there; they are not controls */
  /* a redraw of the tab you are already on replaces the content in place: nothing slides, pops or redraws itself again */
  main.still>:not(.sk),main.still .price,main.still .heart.on svg,main.still .skel{animation:none}main.still .ln,.chartbox.moved .ln{animation:none;stroke-dashoffset:0}
  @media (prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:1ms!important;animation-delay:0s!important;transition-duration:1ms!important}.sk,.skel,.pgo.dirty{animation:none!important}}
  /* phone target floor: last, so no later rule can shrink a control under 44px */
  @media (max-width:600px){.cp,.mini,.scan summary,.undo button,label.row2,.view,.gbox .places>.link-btn{min-height:44px}label.row2{align-items:center}.undo button{display:inline-flex;align-items:center}.cp-x{width:44px;min-height:44px}}
  /* the chart's range switch only changes what is shown, so it is quieter than "how soon", which changes the advice */
  .hgroup .seg button[aria-pressed=true]{background:var(--surface);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--ink)}
  /* the verdict and the "how soon" choice are one block: the one element that keeps the sticker border and shadow */
  .vblock{border:2px solid var(--ink);border-radius:var(--r-m);box-shadow:var(--e-ink);background:var(--chip);color:var(--ink);padding-bottom:var(--s3)}.vblock.buy{background:var(--mint)}.vblock.wait{background:var(--yellow)}
  .w .buynow .vblock>.vcard{margin:0;border:0;border-radius:calc(var(--r-m) - 2px);box-shadow:none;background:transparent}.vblock>.bn-q{margin:0 var(--s4) 6px;color:var(--ink)}
  .w .vblock>.seg{margin:0 var(--s3);background:#fff;border:1px solid var(--ink)}.w .vblock>.seg button{color:var(--ink)}.w .vblock>.seg button[aria-pressed=true]{background:var(--ink);color:#fff}
  .vblock>[hidden]{display:none}.vblock:has(>.hz[hidden]){padding-bottom:0}
  /* your own controls: black buttons and a black selected range, on a pale box */
  .trapbox{background:#F3F6FC;border-color:#DCE4F3}
  .w .trapbox .stp-b{background:var(--ink);color:#fff}.w .trapbox .stp-b:hover{background:#2F2F36}.w .trapbox .stp-b:active{background:#44444D}
  .w .trapbox .btn{background:var(--ink);border-color:var(--ink);color:#fff}.w .trapbox .btn:hover{background:#2F2F36;border-color:#2F2F36}
  .w [hidden]{display:none!important}
  /* the same sliding pill under "how soon", and a calm change of colour and text when the answer changes */
  .w .vblock>.seg{position:relative;isolation:isolate}
  .w .vblock>.seg::before{content:"";position:absolute;z-index:-1;top:3px;bottom:3px;left:3px;width:calc((100% - 10px)/3);border-radius:var(--r-pill);background:var(--ink);transform:translateX(calc(var(--i,1)*(100% + 2px)));transition:transform .32s cubic-bezier(.2,.8,.2,1)}
  .w .vblock>.seg button{position:relative;transition:color .25s}.w .vblock>.seg button[aria-pressed=true]{background:transparent;color:#fff}
  .w .vblock{transition:background-color .32s cubic-bezier(.2,.8,.2,1)}.w .vblock>.vcard,.w .vblock>.bn-q{transition:color .32s}
  .w .tabs i{transition:transform .32s cubic-bezier(.2,.8,.2,1)}.w .tabs button{transition:color .25s}
  /* chart range: one black pill that slides to the choice */
  .hgroup .seg{position:relative;isolation:isolate}
  .hgroup .seg::before{content:"";position:absolute;z-index:-1;top:3px;bottom:3px;left:3px;width:calc((100% - 12px)/4);border-radius:var(--r-pill);background:var(--ink);transform:translateX(calc(var(--i,1)*(100% + 2px)));transition:transform .32s cubic-bezier(.2,.8,.2,1)}
  .w .hgroup .seg button{transition:color .2s}.w .hgroup .seg button[aria-pressed=true]{background:transparent;color:#fff;box-shadow:none}
  /* price colour code: dearer is red, cheaper is money green; the words still say which */
  .w .chg-pill{background:#DCF6E6;color:#0A6B39}.w .chg-pill.up{background:#FDE3E1;color:#A4161D}
  .w .st-wrap .tag{background:#DCF6E6;color:#0A6B39}.w .st-wrap .tag.y{background:#FDE3E1;color:#A4161D}
  .w .in-pill.up{background:#A4161D;color:#fff}.w .in-pill.down{background:#0A6B39;color:#fff}
  .w .bp-verdict.bad{background:#FDE3E1;color:#A4161D}.w .bp-verdict.good{background:#DCF6E6;color:#0A6B39}
  /* the same code on the side tab and the watchlist */
  .w .delta,.delta{background:#DCF6E6;color:#0A6B39}.w .delta.up,.delta.up{background:#FDE3E1;color:#A4161D}.w .wrow .chg{color:#0A6B39}.w .wrow .chg.up{color:#A4161D}
  /* seller warnings */
  .w .seller .schip.alert,.w .schip.alert{background:#C0222A;color:#fff;font-weight:700;padding:3px 10px;border-radius:var(--r-pill)}.w .seller .schip.up{color:#A4161D}
  /* the verdict card's colour ladder: how good a moment this is to buy. The headline says it in words too. */
  .w .vblock.lv-great{background:#0A6B39}.w .vblock.lv-great>.vcard,.w .vblock.lv-great>.bn-q{color:#fff}.w .vblock.lv-great .info{background:#fff;color:var(--ink);border-color:#fff}.w .vblock.lv-good{background:#9BF0C4}
  .w .vblock.lv-fair{background:var(--yellow)}.w .vblock.lv-wait{background:#FFB866}.w .vblock.lv-high{background:#FF968F}.w .vblock.lv-none{background:var(--chip)}
  /* compare: one answer first (a bold card with its own button), then confirmed matches, then listings to check */
  .w .cmp-sum{display:flex;flex-direction:column;align-items:stretch;gap:var(--s1);margin:0;padding:var(--s3) var(--s4) var(--s4);border:2px solid var(--ink);border-radius:var(--r-m);box-shadow:var(--e-ink);background:var(--chip);color:var(--ink)}
  .w .cmp-sum.save,.w .cmp-sum.here{background:#DCF6E6}.w .cmp-sum.maybe{background:var(--yellow-soft)}
  .w .cmp-sum .cs-k{font-size:var(--t2);font-weight:700}.w .cmp-sum>b{font-size:var(--t5);line-height:1.15}.w .cmp-sum .cs-d{font-size:var(--t2);font-weight:600}.w .cmp-sum .cs-go{margin-top:var(--s2)}
  .cmp-list{border:1px solid var(--line);border-radius:var(--r-m);overflow:hidden}
  .w .cmp-list>.cmp-r{display:grid;grid-template-columns:minmax(0,1fr) auto 14px;gap:var(--s3);align-items:center;margin:0;border:0;border-top:1px solid var(--line);border-radius:0;padding:var(--s3);background:none}
  .w .cmp-list>.cmp-r:first-child{border-top:0}.w .cmp-list>a.cmp-r:hover{background:var(--chip)}.w .cmp-list>.cmp-r.here{background:var(--chip)}.cmp-r .chev{width:14px;height:14px}
  .cr-n{display:flex;flex-direction:column;gap:var(--s1);min-width:0}.cr-n .sn{font-weight:700;overflow-wrap:anywhere}.w .cr-n .meta{margin:0}.cr-why{display:flex;flex-wrap:wrap;gap:var(--s1)}.w .cr-why .chk{background:var(--yellow-soft);color:var(--ink);font-weight:600}
  .cr-p{display:flex;flex-direction:column;align-items:flex-end;gap:var(--s1)}.cr-p>b{font-size:var(--t3)}
  .w .cr-p .cbadge{font-size:var(--t1);font-weight:600;padding:1px 8px;border-radius:var(--r-pill);white-space:nowrap;color:var(--ink-2)}.w .cr-p .cbadge.dn{background:#DCF6E6;color:#0A6B39}.w .cr-p .cbadge.up{background:#FDE3E1;color:#A4161D}
  .cmp-foot{margin-top:var(--s3)}.w .cmp-foot .meta{margin:var(--s1) 0 0}
  .more-stores{margin-top:var(--s3);border-top:1px solid var(--line)}.more-stores>summary,.sh-how>summary{display:flex;align-items:center;justify-content:space-between;gap:var(--s2);min-height:44px;cursor:pointer;font-size:var(--t2);font-weight:700;list-style:none}.more-stores>summary::-webkit-details-marker,.sh-how>summary::-webkit-details-marker{display:none}.more-stores[open]>summary .chev,.sh-how[open]>summary .chev{transform:rotate(90deg)}
  .w .cmpcard .stores{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s2)}.w .cmpcard .store{justify-content:flex-start;min-width:0;white-space:nowrap;overflow:hidden}.w .store[hidden]{display:none}
  /* seller sheet and "How we know this": who, the numbers, then one fact per row */
  .sh-top{display:flex;justify-content:space-between;align-items:flex-start;gap:var(--s3)}.sh-top>div{min-width:0}.sh-top b{font-size:var(--t3);overflow-wrap:anywhere}.w .sh-top .meta{margin:var(--s1) 0 0}
  .sh-tier{flex:none;max-width:45%;font-size:var(--t1);font-weight:700;padding:3px 10px;border-radius:var(--r-m);background:var(--chip)}.sh-tier.look{background:var(--yellow-soft);color:#8A4B00}.sh-tier.fine{background:#DCF6E6;color:#0A6B39}
  .sh-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:var(--s2)}.sh-tile{display:flex;flex-direction:column;gap:2px;padding:var(--s2) var(--s3) var(--s3);border:1px solid var(--line);border-radius:var(--r-s)}.sh-tile b{font-size:var(--t4)}.w .sh-tile .meta{margin:0;color:var(--ink)}.sh-tile.warn{background:var(--yellow-soft);border-color:transparent}.sh-tile.bad{background:#FDE3E1;border-color:transparent}
  .fact{display:grid;grid-template-columns:32px minmax(0,1fr);gap:var(--s3);align-items:center;padding-top:var(--s3);border-top:1px solid var(--line)}.fact b{font-size:var(--t2);overflow-wrap:anywhere}.w .fact .meta{margin:2px 0 0}.fi{width:32px;height:32px;border-radius:var(--r-s);display:grid;place-items:center;background:var(--wash)}.fi svg{width:16px;height:16px}.fact.ok .fi{background:#DCF6E6}.fact.warn .fi{background:var(--yellow-soft)}
  .sh-how{border-top:1px solid var(--line)}
  .promise{display:flex;flex-wrap:wrap;gap:var(--s2);padding:var(--s3);border-radius:var(--r-s);background:var(--chip)}.promise span{font-size:var(--t1);font-weight:700;padding:3px 10px;border-radius:var(--r-pill);background:#DCF6E6;color:#0A6B39}
`,
};
