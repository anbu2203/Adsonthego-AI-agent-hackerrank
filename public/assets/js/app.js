const $ = (id) => document.getElementById(id),
  el = (t, x, p, c) => {
    const e = document.createElement(t);
    if (x != null) e.textContent = x;
    if (c) e.className = c;
    p && p.appendChild(e);
    return e;
  };
let rows = [],
  plan = null;
const SAMPLE = `Ad name,Ad set name,Amount spent (INR),Results,Result indicator,Return rate
Festive video,Chennai,6000,48,purchase,6
Offer still,Chennai,4500,25,purchase,5
Founder story,Bengaluru,3000,30,purchase,14
New carousel,Bengaluru,900,4,purchase,3`;
const fill = (s, opts, v, blank) => {
  s.textContent = "";
  if (blank) el("option", blank, s).value = "";
  opts.forEach((o) => el("option", o, s));
  s.value = v || "";
};
function load(data) {
  rows = data;
  $("out").hidden = true;
  if (!rows.length) {
    $("msg").textContent = "No rows found. Export the table at ad level and try again.";
    return;
  }
  const keys = Object.keys(rows[0]),
    d = Engine.detect(keys);
  for (const id of ["name", "spend", "results"]) fill($(id), keys, d[id], "Choose a column");
  fill($("group"), keys, d.group, "None");
  fill($("guard"), keys, keys.includes("Return rate") ? "Return rate" : "", "None");
  const types = d.type ? [...new Set(rows.map((r) => r[d.type]).filter(Boolean))] : [];
  $("typeWrap").hidden = types.length < 2;
  fill($("type"), types, types[0]);
  $("msg").textContent = `Read ${rows.length} rows.`;
  $("limit").value = $("maxCpr").value = ""; // rules from an earlier file must not carry over
  $("setup").hidden = false;
  $("setup").scrollIntoView();
}
const script = (src) =>
  new Promise((ok, no) => {
    const s = el("script", null, document.head);
    s.src = src;
    s.onload = ok;
    s.onerror = no;
  });
$("file").onchange = async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    if (f.size > 5e6) throw new Error("That file is over 5 MB. Export a shorter date range.");
    if (/\.xlsx$/i.test(f.name)) {
      if (!window.XLSX) await script("https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js");
      const wb = XLSX.read(await f.arrayBuffer());
      load(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" }));
    } else load(Engine.parseCSV(await f.text()));
  } catch (err) {
    $("msg").textContent = err.message || "The file could not be read. Try exporting it as CSV.";
  }
  e.target.value = "";
};
$("sample").onclick = () => {
  load(Engine.parseCSV(SAMPLE));
  $("budget").value = 10000;
  $("limit").value = 10;
};
$("run").onclick = () => {
  const n = (id) => Engine.num($(id).value),
    d = Engine.detect(Object.keys(rows[0]));
  const m = {
    name: $("name").value,
    group: $("group").value,
    spend: $("spend").value,
    results: $("results").value,
    type: d.type,
    guard: $("guard").value,
  };
  const o = {
    budget: n("budget"),
    maxCpr: Math.max(0, n("maxCpr") || 0),
    minResults: Math.max(1, n("minResults") || 10),
    maxShare: Math.min(100, Math.max(1, n("maxShare") || 60)),
    growth: Math.max(0.1, n("growth") || 1.5),
    op: $("op").value,
    limit: n("limit"),
    type: $("typeWrap").hidden ? "" : $("type").value,
  };
  const fail = (t) => {
    $("msg").textContent = t;
    $("out").hidden = true;
    $("start").scrollIntoView();
  };
  if (!m.name || !m.spend || !m.results) return fail("Choose the ad name, amount spent and results columns.");
  if (!(o.budget > 0)) return fail("Enter your next budget.");
  if (m.guard && o.limit == null) return fail("Enter a limit for the protected metric, or set it to None.");
  plan = Engine.analyse(rows, m, o);
  if (plan.error) return fail("No usable rows. Check the columns you chose.");
  const cur = (m.spend.match(/\((\w{3})\)/) || [])[1] || "",
    money = (x) => (cur ? cur + " " : "") + x.toLocaleString(undefined, { maximumFractionDigits: 2 });
  $("bar").textContent = "";
  plan.ads
    .filter((a) => a.amount)
    .forEach((a) => (el("i", null, $("bar")).style.width = (a.amount / o.budget) * 100 + "%"));
  $("summary").textContent =
    `${money(o.budget - plan.unallocated)} allocated, ${money(plan.unallocated)} held back.` +
    (plan.unallocated > 0 ? " Hold it, or use a small part to test the ads marked Test." : "");
  $("cards").textContent = "";
  for (const a of plan.ads) {
    const c = el("div", null, $("cards"), "card " + a.status);
    el(
      "b",
      `${{ fund: a.amount ? "Fund" : "Hold", test: "Test", stop: "Stop" }[a.status]}: ${a.name}` +
        (a.group ? ` (${a.group})` : ""),
      c,
    );
    if (a.amount)
      el("p", `${money(a.amount)}, about ${Math.floor(a.expected)} results if cost stays the same`, c);
    el(
      "p",
      a.cpr
        ? `${money(a.spend)} spent, ${a.results} results, ${money(a.cpr)} each`
        : `${money(a.spend)} spent, no results`,
      c,
      "m",
    );
    el("p", a.status === "fund" && !a.amount ? "Good, but the budget went to cheaper ads." : a.why, c, "m");
  }
  $("ai").textContent = "";
  $("out").hidden = false;
  window.sliding || $("out").scrollIntoView();
};
$("download").onclick = () => {
  const q = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const t = [
    ["Ad", "Ad set", "Decision", "Amount", "Spent", "Results", "Reason"],
    ...plan.ads.map((a) => [a.name, a.group, a.status, a.amount, a.spend, a.results, a.why]),
    ["Unallocated", "", "", plan.unallocated],
  ]
    .map((r) => r.map(q).join(","))
    .join("\n");
  const l = el("a");
  l.href = URL.createObjectURL(new Blob([t], { type: "text/csv" }));
  l.download = "budget-plan.csv";
  l.click();
  URL.revokeObjectURL(l.href);
};
$("explain").onclick = async () => {
  $("explain").disabled = true;
  $("ai").textContent = "Writing…";
  try {
    const ads = plan.ads.slice(0, 15).map((a, i) => ({
      id: String.fromCharCode(65 + i),
      status: a.status,
      amount: a.amount,
      spend: a.spend,
      results: a.results,
    }));
    const r = await fetch("/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ads, unallocated: plan.unallocated }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error);
    $("ai").textContent = j.text.replace(
      /\bAd ([A-O])\b/g,
      (x, l) => plan.ads[l.charCodeAt(0) - 65]?.name || x,
    );
  } catch (e) {
    $("ai").textContent =
      "The AI explanation is unavailable right now. Your plan above is complete without it.";
  }
  $("explain").disabled = false;
};
fetch("/api/explain")
  .then((r) => r.json())
  .then((j) => {
    $("explain").hidden = $("consent").hidden = !j.enabled;
  })
  .catch(() => {});
new IntersectionObserver((es) => es.forEach((x) => x.isIntersecting && x.target.classList.add("on")), {
  threshold: 0.05,
}).observe($("start"));
