(() => {
  const hide = () => document.getElementById("loader")?.classList.add("done");
  if (document.readyState === "complete") hide();
  else addEventListener("load", hide);
  setTimeout(hide, 3000);
})();
