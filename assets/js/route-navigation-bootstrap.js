/* Route-scoped bootstrap for the shared Academy/Python navigation. */
(() => {
  "use strict";
  const source = document.currentScript;
  if (!source || document.querySelector('script[data-route-navigation-engine="loaded"]')) return;
  const engine = document.createElement("script");
  engine.src = "./assets/js/learning-shell-navigation.js";
  engine.async = false;
  engine.dataset.routeNavigationEngine = "loaded";
  document.head.appendChild(engine);
})();
