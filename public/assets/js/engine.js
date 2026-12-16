(function (g) {
  function parseCSV(t) {
    const R = [];
    let r = [],
      c = "",
      q = false;
    t = t.replace(/^\uFEFF/, "");
    for (let i = 0; i < t.length; i++) {
      const h = t[i];
      if (q) {
        if (h == '"') {
          if (t[i + 1] == '"') {
            c += '"';
            i++;
          } else q = false;
        } else c += h;
      } else if (h == '"') q = true;
      else if (h == ",") {
        r.push(c);
        c = "";
      } else if (h == "\n") {
        r.push(c.replace(/\r$/, ""));
        R.push(r);
        r = [];
        c = "";
      } else c += h;
    }
    if (c || r.length) {
      r.push(c);
      R.push(r);
    }
    const k = R.shift() || [];
    return R.filter((v) => v.some((x) => x !== "")).map((v) =>
      Object.fromEntries(k.map((n, i) => [n.trim(), v[i] ?? ""])),
    );
  }
  const num = (v) => {
    if (v == null || v === "") return null;
    const n = Number(String(v).replace(/[,%\s₹$€£]|^(INR|USD|Rs\.?)/gi, ""));
    return Number.isFinite(n) ? n : null;
  };
  function detect(keys) {
    const f = (...p) => {
      for (const re of p) {
        const k = keys.find((k) => re.test(k));
        if (k) return k;
      }
      return "";
    };
    return {
      name: f(/^ad name$/i, /^ad set name$/i, /^campaign name$/i, /name/i),
      group: f(/^ad set name$/i, /^campaign name$/i),
      spend: f(/^amount spent/i, /spend|cost$/i),
      results: f(/^results$/i, /purchases|leads|conversions/i),
      type: f(/result (indicator|type)/i),
    };
  }
  function analyse(rows, m, o) {
    const map = new Map(),
      types = new Set();
    for (const r of rows) {
      const name = String(r[m.name] ?? "").trim(),
        spend = num(r[m.spend]);
      if (!name || spend == null || spend < 0) continue;
      const type = m.type ? String(r[m.type] ?? "").trim() : "";
      if (o.type && type && type !== o.type) continue; // rows with no results have no type
      if (type) types.add(type);
      const group = m.group && m.group !== m.name ? String(r[m.group] ?? "") : "",
        key = group + "\u0000" + name;
      const a = map.get(key) || { name, group, spend: 0, results: 0, gs: 0, gw: 0 };
      a.spend += spend;
      a.results += num(r[m.results]) || 0;
      const gv = m.guard ? num(r[m.guard]) : null;
      if (gv != null) {
        a.gs += gv * spend;
        a.gw += spend;
      }
      map.set(key, a);
    }
    if (types.size > 1) return { error: "mixed", types: [...types] };
    if (!map.size) return { error: "empty" };
    const min = o.minResults,
      ads = [...map.values()].map((a) => {
        const cpr = a.results > 0 ? a.spend / a.results : null,
          low = a.results - 1.28 * Math.sqrt(a.results),
          high = low > 0 ? a.spend / low : null,
          guard = a.gw ? a.gs / a.gw : null;
        let status = "fund",
          why = "Enough results at an acceptable cost.";
        if (!a.spend) {
          status = "test";
          why = "No spend yet, so there is nothing to judge.";
        } else if (m.guard && o.limit != null && guard == null) {
          status = "test";
          why = "The protected metric is missing for this ad.";
        } else if (m.guard && o.limit != null && (o.op === "<=" ? guard > o.limit : guard < o.limit)) {
          status = "stop";
          why = `${m.guard} is ${+guard.toFixed(2)}, outside your limit of ${o.limit}.`;
        } else if (a.results < min) {
          status = "test";
          why = `Only ${a.results} results. At least ${min} are needed to judge it.`;
        } else if (o.maxCpr && cpr > o.maxCpr) {
          status = "stop";
          why = "Cost per result is above your maximum.";
        } else if (o.maxCpr && high > o.maxCpr) {
          status = "test";
          why = "The average is within your maximum, but the likely range is not.";
        }
        return { ...a, cpr, high, guard, status, why, amount: 0 };
      });
    let left = o.budget;
    const cap = (o.budget * o.maxShare) / 100;
    for (const a of ads.filter((a) => a.status === "fund").sort((x, y) => x.cpr - y.cpr)) {
      a.amount = Math.floor(Math.max(0, Math.min(left, cap, a.spend * o.growth)) * 100) / 100;
      left = Math.round((left - a.amount) * 100) / 100;
      a.expected = a.amount / a.cpr;
    }
    ads.sort((x, y) => y.amount - x.amount || (x.cpr ?? 1e12) - (y.cpr ?? 1e12));
    return { ads, unallocated: left, type: [...types][0] || "" };
  }
  const api = { parseCSV, num, detect, analyse };
  if (typeof module !== "undefined") module.exports = api;
  else g.Engine = api;
})(this);
