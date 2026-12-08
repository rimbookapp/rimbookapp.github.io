(function () {
  function start() {
    var bar = document.querySelector(".bar");
    if (!bar) return;
    var button = bar.querySelector(".bar-menu");
    var list = bar.querySelector(".bar-links");
    var links = Array.prototype.slice.call(list.querySelectorAll("a"));
    var compact = window.matchMedia("(max-width: 699px)");

    function isOpen() {
      return bar.classList.contains("open");
    }

    function setOpen(open, returnFocus, fromKeyboard) {
      bar.classList.toggle("open", open);
      button.setAttribute("aria-expanded", open ? "true" : "false");
      button.setAttribute("aria-label", open ? "Close menu" : "Menu");
      if (open && fromKeyboard) {
        window.setTimeout(function () { links[0].focus(); }, 30);
      } else if (returnFocus) {
        button.focus();
      }
    }

    button.addEventListener("click", function (event) { setOpen(!isOpen(), false, event.detail === 0); });

    links.forEach(function (link) {
      link.addEventListener("click", function () {
        if (isOpen()) setOpen(false, false);
      });
    });

    document.addEventListener("click", function (event) {
      if (!isOpen()) return;
      if (button.contains(event.target) || list.contains(event.target)) return;
      setOpen(false, false);
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen()) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false, true);
        return;
      }
      if (event.key !== "Tab") return;
      var focusables = [button].concat(links);
      var index = focusables.indexOf(document.activeElement);
      var next = event.shiftKey ? index - 1 : index + 1;
      if (index === -1) next = 0;
      if (next < 0) next = focusables.length - 1;
      if (next >= focusables.length) next = 0;
      event.preventDefault();
      focusables[next].focus();
    });

    compact.addEventListener("change", function () {
      if (!compact.matches && isOpen()) setOpen(false, false);
    });

    var tracked = links.map(function (link) {
      var hash = link.getAttribute("href").split("#")[1];
      return { link: link, target: hash ? document.getElementById(hash) : null };
    }).filter(function (item) { return item.target; });

    if (!tracked.length) return;
    var queued = false;

    function highlight() {
      queued = false;
      var probe = bar.getBoundingClientRect().bottom + 120;
      var current = null;
      var currentTop = -Infinity;
      tracked.forEach(function (item) {
        if (item.target.hidden) return;
        var box = item.target.getBoundingClientRect();
        if (box.top <= probe && box.bottom > probe && box.top > currentTop) {
          current = item;
          currentTop = box.top;
        }
      });
      tracked.forEach(function (item) {
        if (item === current) {
          item.link.setAttribute("aria-current", "true");
        } else {
          item.link.removeAttribute("aria-current");
        }
      });
    }

    function schedule() {
      if (queued) return;
      queued = true;
      window.requestAnimationFrame(highlight);
    }

    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    schedule();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
