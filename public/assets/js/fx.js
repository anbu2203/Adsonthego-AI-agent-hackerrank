(() => {
  const io = new IntersectionObserver(
    (es) => es.forEach((e) => e.isIntersecting && e.target.classList.add("on")),
    { threshold: 0.08 },
  );
  document.querySelectorAll(".reveal").forEach((n) => io.observe(n));
  const stage = document.getElementById("stage"),
    cv = document.getElementById("flow"),
    x = cv.getContext("2d");
  const still = false;
  const tiles = [...stage.querySelectorAll(".tile")];
  let paths = [],
    visible = true,
    raf = 0,
    last = 0;
  function layout() {
    const d = Math.min(devicePixelRatio || 1, 2),
      b = stage.getBoundingClientRect(),
      s = document.getElementById("source");
    cv.width = b.width * d;
    cv.height = b.height * d;
    x.setTransform(d, 0, 0, d, 0, 0);
    const sx = b.width / 2,
      sy = s.offsetTop + s.offsetHeight;
    paths = tiles
      .filter((t) => +t.dataset.share)
      .map((t) => ({
        share: +t.dataset.share,
        p: [
          sx,
          sy,
          sx,
          sy + 130,
          t.offsetLeft + t.offsetWidth / 2,
          t.offsetTop - 140,
          t.offsetLeft + t.offsetWidth / 2,
          t.offsetTop,
        ],
      }));
  }
  const at = (p, t) => {
    const u = 1 - t,
      a = u * u * u,
      b = 3 * u * u * t,
      c = 3 * u * t * t,
      d = t * t * t;
    return [a * p[0] + b * p[2] + c * p[4] + d * p[6], a * p[1] + b * p[3] + c * p[5] + d * p[7]];
  };
  function draw(now) {
    x.clearRect(0, 0, cv.width, cv.height);
    for (const { p, share } of paths) {
      x.beginPath();
      x.moveTo(p[0], p[1]);
      x.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]);
      x.strokeStyle = "rgba(34,184,207,.28)";
      x.lineWidth = 2 + share * 9;
      x.stroke();
      const n = Math.round(share * 36);
      for (let i = 0; i < n; i++) {
        const t = (now / 1900 + i / n) % 1,
          [px, py] = at(p, t);
        x.globalAlpha = Math.sin(Math.PI * t);
        x.fillStyle = i % 3 ? "#5fe0b7" : "#eefafa";
        x.beginPath();
        x.arc(px + Math.sin(i * 7) * share * 5, py, 3.4, 0, 7);
        x.fill();
      }
      x.globalAlpha = 1;
    }
  }
  function loop(now) {
    draw(now);
    raf = requestAnimationFrame(loop);
  }
  function sync() {
    cancelAnimationFrame(raf);
    if (still) draw(900);
    else if (visible && !document.hidden) raf = requestAnimationFrame(loop);
  }
  new ResizeObserver(() => {
    layout();
    sync();
  }).observe(stage);
  new IntersectionObserver((e) => {
    visible = e[0].isIntersecting;
    sync();
  }).observe(stage);
  document.addEventListener("visibilitychange", sync);
  sync();
  stage.addEventListener("pointermove", (e) => {
    const b = stage.getBoundingClientRect(),
      r = (e.clientX - b.left) / b.width - 0.5;
    tiles.forEach((t) => t.style.setProperty("--ry", r * 16 + "deg"));
  });
})();
