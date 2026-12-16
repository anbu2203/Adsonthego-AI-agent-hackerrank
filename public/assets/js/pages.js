document
  .querySelectorAll(".reveal")
  .forEach((n) => new IntersectionObserver((e) => e[0].isIntersecting && n.classList.add("on")).observe(n));
