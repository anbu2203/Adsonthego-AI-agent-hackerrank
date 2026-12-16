// Friendly error screen for unexpected script failures.
(() => {
  const show = () => {
    if (document.getElementById("crash") || !document.body) return;
    const box = document.createElement("div");
    box.id = "crash";
    box.className = "screen";
    box.setAttribute("role", "alertdialog");
    box.innerHTML =
      '<div class="panel"><h2>Something went wrong</h2><p>Your report has not been uploaded. Reload the page and try again.</p><button class="btn solid">Reload</button></div>';
    box.querySelector("button").onclick = () => location.reload();
    document.body.appendChild(box);
  };
  // only failures in our own scripts; a background network hiccup is not a crash
  addEventListener("error", (e) => e.error && e.filename.startsWith(location.origin) && show());
})();
