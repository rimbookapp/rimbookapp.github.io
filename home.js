(function () {
  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var native = window.CSS && CSS.supports &&
    CSS.supports("(animation-timeline: view()) and (animation-range: cover 0% cover 100%)");
  var canObserve = "IntersectionObserver" in window;

  if (!native) root.classList.add("js-scroll");
  if (canObserve && !reduceMotion.matches) root.classList.add("js-motion");

  function moving() {
    return !reduceMotion.matches;
  }

  function scrollFallback() {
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

    if (canObserve) {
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

  function countUps() {
    var stats = Array.prototype.slice.call(document.querySelectorAll(".count-up"));
    if (!canObserve) {
      stats.forEach(function (stat) { stat.classList.add("in-view"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { threshold: .5 });
    stats.forEach(function (stat) { observer.observe(stat); });
  }

  function loops() {
    if (!canObserve) return;
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        entry.target.classList.toggle("playing", entry.isIntersecting);
      });
    }, { threshold: .15 });
    document.querySelectorAll("[data-loop]").forEach(function (element) { observer.observe(element); });
  }

  function marquee() {
    var panel = document.querySelector(".marquee-panel");
    if (!panel) return;
    var toggle = panel.querySelector(".marquee-toggle");
    toggle.addEventListener("click", function () {
      var paused = panel.classList.toggle("paused");
      toggle.setAttribute("aria-pressed", paused ? "true" : "false");
      toggle.textContent = paused ? "Play" : "Pause";
    });
  }

  function practiceCourt() {
    var panel = document.querySelector(".try-panel");
    if (!panel || !window.SVGElement) return;
    panel.hidden = false;
    var namespace = "http://www.w3.org/2000/svg";
    var surface = panel.querySelector(".try-court");
    var svg = surface.querySelector("svg");
    var layer = svg.querySelector(".try-shots");
    var aim = svg.querySelector(".aim");
    var live = panel.querySelector(".try-live");
    var fields = {
      fg: panel.querySelector(".try-fg"),
      pct: panel.querySelector(".try-pct"),
      three: panel.querySelector(".try-three"),
      pts: panel.querySelector(".try-pts")
    };
    var percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 0 });
    var state = { attempts: 0, made: 0, threeAttempts: 0, threesMade: 0, points: 0 };
    var cursor = { x: 250, y: 200 };

    function isThree(x, y) {
      if (y < 100) return x < 30 || x > 470;
      var dx = x - 250;
      var dy = y - 52.8;
      return Math.sqrt(dx * dx + dy * dy) > 225;
    }

    function bump(element) {
      if (moving() && element.animate) {
        element.animate([{ transform: "scale(1.18)" }, { transform: "scale(1)" }], { duration: 320, easing: "cubic-bezier(.22, 1, .36, 1)" });
      }
    }

    function render(changed) {
      fields.fg.textContent = state.made + "/" + state.attempts;
      fields.pct.textContent = state.attempts ? percent.format(state.made / state.attempts) : "–";
      fields.three.textContent = state.threesMade + "/" + state.threeAttempts;
      fields.pts.textContent = String(state.points);
      changed.forEach(bump);
    }

    function mark(x, y, made) {
      var group = document.createElementNS(namespace, "g");
      group.setAttribute("class", "try-mark " + (made ? "made" : "miss"));
      group.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")");
      var shape;
      if (made) {
        shape = document.createElementNS(namespace, "circle");
        shape.setAttribute("r", "10");
      } else {
        shape = document.createElementNS(namespace, "path");
        shape.setAttribute("d", "M-10 -10l20 20m0-20l-20 20");
      }
      var inner = document.createElementNS(namespace, "g");
      inner.appendChild(shape);
      group.appendChild(inner);
      layer.appendChild(group);
      inner.setAttribute("class", "try-pop");
    }

    function shoot(x, y) {
      x = Math.min(500, Math.max(0, x));
      y = Math.min(390, Math.max(0, y));
      var made = state.attempts % 2 === 0;
      var three = isThree(x, y);
      state.attempts += 1;
      if (three) state.threeAttempts += 1;
      if (made) {
        state.made += 1;
        state.points += three ? 3 : 2;
        if (three) state.threesMade += 1;
      }
      mark(x, y, made);
      var changed = [fields.fg, fields.pct];
      if (three) changed.push(fields.three);
      if (made) changed.push(fields.pts);
      render(changed);
      live.textContent = (made ? "Made " : "Missed ") + (three ? "a three. " : "a two. ") +
        state.made + " of " + state.attempts + ", " + percent.format(state.made / state.attempts) + ", " + state.points + " points.";
    }

    function moveAim() {
      aim.setAttribute("transform", "translate(" + cursor.x + " " + cursor.y + ")");
    }

    surface.addEventListener("click", function (event) {
      var matrix = svg.getScreenCTM();
      if (!matrix) return;
      var point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      var local = point.matrixTransform(matrix.inverse());
      if (local.x < 0 || local.x > 500 || local.y < 0 || local.y > 390) return;
      cursor.x = Math.round(local.x);
      cursor.y = Math.round(local.y);
      moveAim();
      shoot(local.x, local.y);
    });

    surface.addEventListener("keydown", function (event) {
      var step = event.shiftKey ? 40 : 12;
      var moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (moves[event.key]) {
        event.preventDefault();
        cursor.x = Math.min(500, Math.max(0, cursor.x + moves[event.key][0]));
        cursor.y = Math.min(390, Math.max(0, cursor.y + moves[event.key][1]));
        moveAim();
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        shoot(cursor.x, cursor.y);
      }
    });

    panel.querySelector(".try-reset").addEventListener("click", function () {
      state = { attempts: 0, made: 0, threeAttempts: 0, threesMade: 0, points: 0 };
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      render([]);
      live.textContent = "Court cleared.";
    });

    moveAim();
    render([]);
  }

  function accordion() {
    var container = document.querySelector(".accordion");
    if (!container) return;
    var items = Array.prototype.slice.call(container.querySelectorAll(".qa"));
    var buttons = items.map(function (item) { return item.querySelector(".qa-q"); });
    var easing = "cubic-bezier(.22, 1, .36, 1)";

    function setOpen(item, open) {
      item.querySelector(".qa-q").setAttribute("aria-expanded", open ? "true" : "false");
      item.querySelector(".qa-a").hidden = !open;
    }

    items.forEach(function (item) { setOpen(item, false); });

    function toggle(item) {
      var opening = item.querySelector(".qa-q").getAttribute("aria-expanded") !== "true";
      var animate = moving() && typeof item.animate === "function";
      var before = animate ? items.map(function (other) { return other.getBoundingClientRect().top; }) : null;
      items.forEach(function (other) {
        if (other !== item) setOpen(other, false);
      });
      setOpen(item, opening);
      if (!animate) return;
      items.forEach(function (other, index) {
        var shift = before[index] - other.getBoundingClientRect().top;
        if (Math.abs(shift) > .5) {
          other.animate([{ transform: "translateY(" + shift + "px)" }, { transform: "translateY(0)" }], { duration: 420, easing: easing });
        }
      });
      if (opening) {
        item.querySelector(".qa-a").animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 380, delay: 60, easing: easing, fill: "backwards" });
      }
    }

    buttons.forEach(function (button, index) {
      button.addEventListener("click", function () { toggle(items[index]); });
      button.addEventListener("keydown", function (event) {
        var target = null;
        if (event.key === "ArrowDown") target = buttons[(index + 1) % buttons.length];
        if (event.key === "ArrowUp") target = buttons[(index - 1 + buttons.length) % buttons.length];
        if (event.key === "Home") target = buttons[0];
        if (event.key === "End") target = buttons[buttons.length - 1];
        if (target) {
          event.preventDefault();
          target.focus();
        }
      });
    });
  }

  function start() {
    if (!native) scrollFallback();
    countUps();
    loops();
    marquee();
    practiceCourt();
    accordion();
    document.addEventListener("touchstart", function () {}, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
