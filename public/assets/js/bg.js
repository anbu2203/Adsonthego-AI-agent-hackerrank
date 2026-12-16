(() => {
  const c = document.getElementById("bg"),
    x = c.getContext("2d");
  let W, H, raf;
  function size() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    c.width = W * d;
    c.height = H * d;
    x.setTransform(d, 0, 0, d, 0, 0);
  }
  function draw(now) {
    const t = now / 1000;
    x.clearRect(0, 0, W, H);
    for (let i = 0; i < 14; i++) {
      const base = H * (0.12 + i * 0.063);
      x.beginPath();
      for (let px = 0; px <= W + 12; px += 12) {
        const y = base + Math.sin(px / 190 + t * 0.7 + i * 0.45) * 38 + Math.sin(px / 90 - t * 0.45 + i) * 14;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      x.strokeStyle = i % 4 ? "#22b8cf" : "#5fe0b7";
      x.globalAlpha = i % 4 ? 0.22 : 0.5;
      x.lineWidth = i % 4 ? 1 : 1.6;
      x.stroke();
      const px = ((t * (60 + i * 9) + i * 170) % (W + 80)) - 40,
        py = base + Math.sin(px / 190 + t * 0.7 + i * 0.45) * 38 + Math.sin(px / 90 - t * 0.45 + i) * 14;
      x.globalAlpha = 0.95;
      x.fillStyle = "#d9fff6";
      x.beginPath();
      x.arc(px, py, 2, 0, 7);
      x.fill();
    }
    x.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  }
  addEventListener("resize", size);
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(draw);
  });
  size();
  raf = requestAnimationFrame(draw);
})();
