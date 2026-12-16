// Liquid glass: a lens layer behind each panel bends the backdrop at its rim, never the text.
// Chromium only; other browsers show clear glass.
(() => {
  if (!/Chrome\//.test(navigator.userAgent)) return;
  const NS = "http://www.w3.org/2000/svg";
  const make = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  const svg = make("svg", { style: "position:absolute;width:0;height:0" });
  document.body.appendChild(svg);
  function map(w, h, r) {
    const c = document.createElement("canvas"),
      cw = (c.width = Math.max(2, (w / 2) | 0)),
      ch = (c.height = Math.max(2, (h / 2) | 0));
    const x = c.getContext("2d"),
      img = x.createImageData(cw, ch),
      band = Math.min(30, w / 3, h / 3);
    for (let j = 0; j < ch; j++)
      for (let i = 0; i < cw; i++) {
        const px = i * 2 - w / 2,
          py = j * 2 - h / 2,
          qx = Math.abs(px) - (w / 2 - r),
          qy = Math.abs(py) - (h / 2 - r);
        const ox = Math.max(qx, 0),
          oy = Math.max(qy, 0),
          len = Math.hypot(ox, oy);
        const depth = r - len - Math.min(Math.max(qx, qy), 0),
          k = Math.max(0, 1 - Math.max(depth, 0) / band) ** 2;
        const nx = (len ? ox / len : qx > qy ? 1 : 0) * Math.sign(px),
          ny = (len ? oy / len : qx > qy ? 0 : 1) * Math.sign(py);
        img.data.set([128 - nx * k * 127, 128 - ny * k * 127, 128, 255], (j * cw + i) * 4);
      }
    x.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  let count = 0;
  const observer = new ResizeObserver((entries) =>
    entries.forEach(({ target: t }) => {
      const w = t.offsetWidth,
        h = t.offsetHeight;
      if (!w || !h || h > 1400) return; // very tall panels are too costly to filter
      t.dataset.lens ||= "lens" + ++count;
      document.getElementById(t.dataset.lens)?.remove();
      const box = { x: 0, y: 0, width: w, height: h };
      const f = make("filter", {
        ...box,
        id: t.dataset.lens,
        filterUnits: "userSpaceOnUse",
        primitiveUnits: "userSpaceOnUse",
        "color-interpolation-filters": "sRGB",
      });
      const r = Math.min(parseFloat(getComputedStyle(t).borderRadius) || 0, w / 2, h / 2);
      f.append(
        make("feImage", { ...box, href: map(w, h, r), preserveAspectRatio: "none", result: "m" }),
        make("feDisplacementMap", {
          in: "SourceGraphic",
          in2: "m",
          scale: 48,
          xChannelSelector: "R",
          yChannelSelector: "G",
        }),
      );
      svg.appendChild(f);
      let lens = t.querySelector(":scope > .lens");
      if (!lens) {
        lens = document.createElement("i");
        lens.className = "lens";
        lens.setAttribute("aria-hidden", "true");
        t.prepend(lens);
        t.classList.add("has-lens");
      }
      lens.style.backdropFilter = `url(#${t.dataset.lens}) blur(0.8px) saturate(160%)`;
    }),
  );
  const scan = () =>
    document
      .querySelectorAll(".g:not(#out):not(#setup), .tile, .source" /* panels that rarely resize */)
      .forEach((e) => {
        if (!e.dataset.seen) {
          e.dataset.seen = 1;
          observer.observe(e);
        }
      });
  scan();
  new MutationObserver(scan).observe(document.querySelector("main"), { childList: true, subtree: true });
})();
