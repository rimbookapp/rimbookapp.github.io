(function () {
  var root = document.documentElement;
  var native = window.CSS && CSS.supports &&
    CSS.supports("(animation-timeline: view()) and (animation-range: cover 0% cover 100%)");
  if (native) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  root.classList.add("js-scroll");

  function start() {
    var targets = Array.prototype.slice.call(document.querySelectorAll("[data-scroll]"));
    var visible = new Set();
    var queued = false;

    function progress(element, viewport) {
      var mode = element.getAttribute("data-scroll");
      if (mode === "page") {
        var range = document.documentElement.scrollHeight - viewport;
        return range > 0 ? window.scrollY / range : 0;
      }
      var box = element.getBoundingClientRect();
      if (mode === "contain") {
        return -box.top / Math.max(1, box.height - viewport);
      }
      return (viewport - box.top) / (viewport + box.height);
    }

    function update() {
      queued = false;
      if (reduceMotion.matches) return;
      var viewport = window.innerHeight;
      visible.forEach(function (element) {
        var value = Math.min(1, Math.max(0, progress(element, viewport)));
        element.style.setProperty("--p", value.toFixed(4));
      });
    }

    function schedule() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(update);
    }

    targets.forEach(function (element) {
      element.style.setProperty("--p", progress(element, window.innerHeight) > 1 ? "1" : "0");
    });

    if ("IntersectionObserver" in window) {
      var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visible.add(entry.target);
          } else {
            visible.delete(entry.target);
            entry.target.style.setProperty("--p", entry.boundingClientRect.top < 0 ? "1" : "0");
          }
        });
        schedule();
      }, { rootMargin: "25% 0px" });
      targets.forEach(function (element) { observer.observe(element); });
    } else {
      targets.forEach(function (element) { visible.add(element); });
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduceMotion.addEventListener("change", schedule);
    schedule();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
