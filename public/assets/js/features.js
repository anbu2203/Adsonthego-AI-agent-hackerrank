(() => {
  const q = (s) => document.querySelector(s),
    out = q("#out"),
    preview = window.isPreview;
  const add = (t, x, p, c) => {
    const e = document.createElement(t);
    if (x != null) e.textContent = x;
    if (c) e.className = c;
    p && p.appendChild(e);
    return e;
  };
  // insights, what-if slider and sharing
  const box = add("div");
  q("#cards").before(box);
  const what = add("label", "What if the budget changes? ");
  const shown = add("b", "", what);
  q("#bar").before(what); // above the summary, so the slider never shifts while you drag it
  const s = add("input", null, what);
  s.type = "range";
  s.oninput = () => {
    window.sliding = true;
    q("#budget").value = s.value;
    q("#run").click();
    window.sliding = false;
  };
  // the range is fixed when a plan is made, never while dragging
  function setRange(budget) {
    const step = 10 ** Math.max(0, Math.floor(Math.log10(budget)) - 2);
    s.step = "any";
    s.min = Math.max(1, Math.floor((budget * 0.25) / step) * step);
    s.max = Math.ceil((budget * 3) / step) * step;
    s.value = budget;
    s.step = step;
  }
  const share = add("div", null, q("#cards").parentNode, "row");
  q("#cards").after(share);
  const summary = () =>
    "AdsOnTheGo plan\n" +
    plan.ads.map((a) => `${a.name}: ${a.status}${a.amount ? " " + a.amount : ""}`).join("\n") +
    `\nHeld back: ${plan.unallocated}`;
  const copy = add("button", "Copy summary", share);
  copy.onclick = () =>
    navigator.clipboard.writeText(summary()).then(
      () => (copy.textContent = "Copied"),
      () => (copy.textContent = "Copy not available"),
    );
  add("button", "Share on WhatsApp", share).onclick = () =>
    open("https://wa.me/?text=" + encodeURIComponent(summary()), "_blank", "noopener");
  if (!preview) add("button", "Print or save PDF", share).onclick = () => print();
  // runs after app.js has handled the same click, so the plan is up to date
  q("#run").addEventListener("click", () => {
    if (!plan || !plan.ads || q("#out").hidden) return;
    const b = Engine.num(q("#budget").value);
    if (!window.sliding) setRange(b);
    shown.textContent = b.toLocaleString(undefined, { maximumFractionDigits: 0 });
    box.textContent = "";
    const st = add("div", null, box, "stats"),
      spend = plan.ads.reduce((n, a) => n + a.spend, 0),
      res = plan.ads.reduce((n, a) => n + a.results, 0),
      f = (n) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });
    for (const [l, v] of [
      ["Next budget", f(b)],
      ["Average cost per result", res ? f(spend / res) : "—"],
      ["Expected results", f(Math.floor(plan.ads.reduce((n, a) => n + (a.amount ? a.expected : 0), 0)))],
      ["Ads to stop", plan.ads.filter((a) => a.status === "stop").length],
    ]) {
      const d = add("div", null, st, "stat");
      add("b", v, d);
      add("span", l, d, "m");
    }
    const ads = plan.ads.filter((a) => a.cpr).slice(0, 8),
      max = Math.max(...ads.map((a) => a.cpr));
    add("h3", "Cost per result (shorter is cheaper)", box);
    for (const a of ads) {
      const r = add("div", null, box, "cmp");
      add("span", a.name, r);
      add("i", null, r).style.width = (a.cpr / max) * 100 + "%";
      add("span", f(a.cpr), r);
    }
  });
  // guided tour for first-time visitors
  const STEPS = [
    [".hero h1", "Welcome. This short tour shows how AdsOnTheGo plans a budget."],
    ["#start", "Add your Meta Ads export here. It is read on your device."],
    [
      "#setup",
      "We loaded sample data. Set your budget and the limits you want to protect.",
      () => q("#setup").hidden && q("#sample").click(),
    ],
    [
      "#out",
      "This is the plan. Drag the slider to try other budgets.",
      () => q("#out").hidden && q("#run").click(),
    ],
    ["#custom", "Need your own rules or reports? Ask for a custom version."],
  ];
  const store = {
    get: (k) => {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    set: (k) => {
      try {
        localStorage.setItem(k, "1");
      } catch {}
    },
  };
  const lock = (on) => document.querySelectorAll("nav, main").forEach((e) => (e.inert = on));
  let i = 0,
    card,
    forced = false;
  const clear = () => document.querySelectorAll(".spot").forEach((e) => e.classList.remove("spot"));
  const end = () => {
    clear();
    card.remove();
    card = null;
    lock(false);
    store.set("tour-v3");
    scrollTo({ top: 0, behavior: "smooth" }); // back to the top once the tour is over
  };
  function step() {
    const [selector, text, before] = STEPS[i];
    before?.();
    clear();
    const target = q(selector);
    target.classList.add("spot", "on");
    setTimeout(() => target.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
    card.textContent = "";
    add("p", `${i + 1} of ${STEPS.length}. ${text}`, card);
    const row = add("div", null, card, "row");
    const next = add("button", i < STEPS.length - 1 ? "Next" : "Start using AdsOnTheGo", row, "btn solid");
    next.onclick = () => (++i < STEPS.length ? step() : end());
    if (!forced) add("button", "Close", row).onclick = end;
    next.focus();
  }
  function start(mustFinish) {
    if (card) return;
    forced = mustFinish === true;
    i = 0;
    card = add("div", null, document.body);
    card.id = "tour";
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", "Guided tour");
    lock(forced);
    step();
  }
  add("button", "Take the tour", q(".hero .copy .row")).onclick = () => start(false);
  // A matte blur covers the page, then slow rings of clarity wave outward from the centre (about 3.2 s).
  function waveIn(done) {
    const veil = add("div", null, document.body, "veil"),
      t0 = performance.now(),
      ms = 3200,
      band = 420;
    const max = Math.hypot(innerWidth, innerHeight) / 2 + band;
    scrollTo(0, 0);
    const frame = (now) => {
      const p = Math.min(1, (now - t0) / ms),
        r = (0.5 - 0.5 * Math.cos(Math.PI * p)) * max;
      const stops = [`transparent ${Math.max(0, r - band)}px`];
      for (let d = band; d >= 0; d -= 14) {
        const near = 1 - d / band,
          ripple = 0.55 + 0.45 * Math.sin(d / 20 - p * 22); // rings travel outward
        stops.push(`rgba(0,0,0,${(near ** 1.4 * ripple).toFixed(3)}) ${Math.max(0, r - d)}px`);
      }
      stops.push(`#000 ${r + 40}px`);
      veil.style.webkitMaskImage =
        veil.style.maskImage = `radial-gradient(circle at 50% 50%, ${stops.join(",")})`;
      if (p < 1) requestAnimationFrame(frame);
      else {
        veil.remove();
        done?.();
      }
    };
    requestAnimationFrame(frame);
  }
  // lets a visitor withdraw their agreement and see the welcome steps again
  const reset = add("button", "Review agreement and tour again", q("footer"), "link");
  reset.onclick = () => {
    ["terms-v2", "tour-v3"].forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
    });
    location.reload();
  };
  // first visit: agree to the terms, then finish the tour
  let gate;
  function check() {
    const reading = ["#terms", "#privacy"].includes(location.hash);
    gate?.remove();
    gate = null;
    if (reading) {
      if (card) {
        card.remove();
        card = null;
        clear();
      }
      lock(false);
      return;
    }
    if (!store.get("terms-v2")) {
      lock(true);
      gate = add("div", null, document.body, "screen");
      gate.setAttribute("role", "dialog");
      gate.setAttribute("aria-modal", "true");
      gate.setAttribute("aria-label", "Terms agreement");
      const panel = add("div", null, gate, "panel");
      add("h2", "Before you start", panel);
      add(
        "p",
        "AdsOnTheGo is a demo. Its plans are estimates, not advice or a guarantee, and AI-written text can be wrong.",
        panel,
      );
      const links = add("p", null, panel);
      add("a", "Read the Terms", links).href = preview ? "#terms" : "/terms";
      links.append(" · ");
      add("a", "Read the Privacy Policy", links).href = preview ? "#privacy" : "/privacy";
      const label = add("label", null, panel),
        box = add("input", null, label);
      box.type = "checkbox";
      label.append("I agree to the Terms and Conditions and have read the Privacy Policy.");
      const go = add("button", "Agree and take the tour", panel, "btn solid");
      go.disabled = true;
      box.onchange = () => (go.disabled = !box.checked);
      go.onclick = () => {
        store.set("terms-v2");
        gate.remove();
        gate = null;
        lock(false);
        waveIn(() => !store.get("tour-v3") && start(true));
      };
    } else if (!store.get("tour-v3")) setTimeout(() => start(true), 500);
  }
  addEventListener("hashchange", () => preview && check());
  check();
  // install as an app on desktop or mobile
  if (!preview) {
    if ("serviceWorker" in navigator && location.protocol === "https:")
      navigator.serviceWorker.register("/sw.js").catch(() => {}) /* offline support is optional */;
    let offered = false;
    addEventListener("beforeinstallprompt", (e) => {
      if (offered) return;
      offered = true;
      e.preventDefault();
      const b = add("button", "Install app", q(".hero .copy .row"));
      b.onclick = () => {
        e.prompt();
        b.remove();
      };
    });
    if (/iPhone|iPad/.test(navigator.userAgent))
      add("p", "To install: tap Share, then Add to Home Screen.", q(".hero .copy"), "m");
  }
})();
