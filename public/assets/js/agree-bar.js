// On the Terms and Privacy pages, remind visitors who have not agreed yet and take them back to the agreement.
(() => {
  const KEY = "terms-v2";
  const agreed = () => {
    try {
      return !!localStorage.getItem(KEY);
    } catch {
      return false;
    }
  };
  const reading = () =>
    window.isPreview
      ? ["#terms", "#privacy"].includes(location.hash)
      : /^\/(terms|privacy)\/?$/.test(location.pathname);
  let bar;
  function sync() {
    bar?.remove();
    bar = null;
    if (!reading() || agreed()) return;
    bar = document.createElement("div");
    bar.className = "agreebar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Agreement reminder");
    bar.innerHTML =
      '<span>You have not agreed to the Terms yet.</span><a class="btn solid">Continue to agree</a>';
    bar.querySelector("a").href = window.isPreview ? "#home" : "/";
    document.body.appendChild(bar);
  }
  addEventListener("hashchange", sync);
  sync();
})();
