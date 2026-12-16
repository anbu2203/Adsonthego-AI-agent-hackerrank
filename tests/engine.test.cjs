const a = require("assert"),
  E = require("../public/assets/js/engine.js");
const rows = E.parseCSV(
  "Ad name,Amount spent (INR),Results,Return rate\nA,6000,48,6\nB,3000,30,14\nC,900,4,3\n,9900,82,7",
);
const m = {
  name: "Ad name",
  group: "",
  spend: "Amount spent (INR)",
  results: "Results",
  type: "",
  guard: "Return rate",
};
const o = { budget: 10000, minResults: 10, maxShare: 60, growth: 1.5, op: "<=", limit: 10 };
const p = E.analyse(rows, m, o),
  by = Object.fromEntries(p.ads.map((x) => [x.name, x]));
a.equal(p.ads.length, 3);
a.equal(by.A.amount, 6000);
a.equal(by.B.status, "stop");
a.equal(by.C.status, "test");
a.equal(p.unallocated, 4000);
a.equal(
  E.analyse(
    [
      { n: "x", s: "1", r: "1", t: "a" },
      { n: "y", s: "1", r: "1", t: "b" },
    ],
    { name: "n", spend: "s", results: "r", type: "t" },
    o,
  ).error,
  "mixed",
);
console.log("tests passed");

// regressions: currency symbols, and ads with no results must not vanish when a result type is chosen
a.equal(E.num("₹1,200"), 1200);
a.equal(E.num("Rs. 90"), 90);
const t = E.analyse(
  [{ n: "x", s: "100", r: "20", t: "purchase" }, { n: "y", s: "50", r: "", t: "" }],
  { name: "n", spend: "s", results: "r", type: "t" },
  { ...o, type: "purchase" },
);
a.equal(t.ads.length, 2);
console.log("regression tests passed");
