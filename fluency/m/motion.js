/* Motion layer for "منبر الطلاقة": GSAP 3 + ScrollTrigger.
   Calm by design: one motion per section, no text or colour changes,
   fully off under prefers-reduced-motion. If GSAP fails to load, the app runs as before. */
(function () {
  "use strict";
  var root = document.documentElement;
  function unlock() { root.classList.remove("m-pre"); }

  try {
    if (!window.gsap || !window.ScrollTrigger || !window.matchMedia) { unlock(); return; }
    gsap.registerPlugin(ScrollTrigger);
    var mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: reduce)", function () { unlock(); });

    mm.add("(prefers-reduced-motion: no-preference)", function () {
      var E = "power2.out";
      var CLEAR = "opacity,transform,filter";
      var SEL = ".card,.unit,.term,.wd,.ch,.rs,.rgroup,.sk,.scen";
      var $ = function (s, r) { return (r || document).querySelector(s); };
      var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
      var undo = [];            /* cleanup callbacks, run when reduced-motion is switched on */

      /* ---------- 1. Hero: words blur in, then the rest settles, numbers count up ---------- */
      var h1 = $("header.hero h1");
      var h1Original = h1 ? h1.innerHTML : "";
      var words = [];
      if (h1 && !h1.children.length) {
        var txt = h1.textContent.trim();
        h1.setAttribute("aria-label", txt);
        h1.textContent = "";
        txt.split(/\s+/).forEach(function (w, i) {          /* split by WORD only: never letters, so Arabic joining stays intact */
          if (i) h1.appendChild(document.createTextNode(" "));
          var s = document.createElement("span");
          s.textContent = w;
          s.setAttribute("aria-hidden", "true");
          s.style.display = "inline-block";
          h1.appendChild(s);
          words.push(s);
        });
        undo.push(function () { h1.innerHTML = h1Original; h1.removeAttribute("aria-label"); });
      }

      var stats = $$("header.hero .stat b");
      var shown = new WeakMap();                              /* number currently displayed per stat */
      function isNum(t) { return /^\d+$/.test(t); }
      function countTo(el, from, to, dur) {
        var o = { v: from };
        gsap.killTweensOf(o);
        var tw = gsap.to(o, {
          v: to, duration: dur, ease: "power1.out",
          onUpdate: function () { el.textContent = String(Math.round(o.v)); obs.takeRecords(); shown.set(el, Math.round(o.v)); },
          onComplete: function () { el.textContent = String(to); obs.takeRecords(); shown.set(el, to); }
        });
        el._mTween && el._mTween.kill();
        el._mTween = tw;
      }
      /* numbers that change later (XP, streak, minutes) tween from old to new instead of jumping */
      var obs = new MutationObserver(function (recs) {
        var seen = [];
        recs.forEach(function (r) {
          var el = r.target.nodeType === 1 ? r.target : r.target.parentNode;
          el = el && el.closest ? el.closest("header.hero .stat b") : null;
          if (el && seen.indexOf(el) < 0) seen.push(el);
        });
        seen.forEach(function (el) {
          var t = el.textContent.trim();
          if (!isNum(t)) return;
          var to = +t, from = shown.has(el) ? shown.get(el) : to;
          if (from === to) return;
          el.textContent = String(from); obs.takeRecords();
          countTo(el, from, to, 0.7);
        });
      });
      stats.forEach(function (el) {
        var t = el.textContent.trim();
        if (isNum(t)) shown.set(el, +t);
        obs.observe(el, { childList: true, characterData: true, subtree: true });
      });
      undo.push(function () {
        obs.disconnect();
        stats.forEach(function (el) { el._mTween && el._mTween.kill(); if (shown.has(el)) el.textContent = String(shown.get(el)); });
      });

      var rest = $$("header.hero .sub, header.hero .stat, header.hero .mission");
      var tl = gsap.timeline({ defaults: { ease: E } });
      if (words.length) {
        tl.fromTo(words, { opacity: 0, filter: "blur(10px)", y: -10 },
          { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.8, stagger: 0.12, clearProps: CLEAR }, 0);
      } else if (h1) {
        tl.fromTo(h1, { opacity: 0 }, { opacity: 1, duration: 0.6, clearProps: "opacity" }, 0);
      }
      tl.fromTo(rest, { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.07, clearProps: "opacity,transform" }, 0.25);
      stats.forEach(function (el) {                           /* count up from 0 on first load */
        var t = el.textContent.trim();
        if (isNum(t) && +t > 0) {
          var to = +t;
          el.textContent = "0"; obs.takeRecords(); shown.set(el, 0);
          tl.add(function () { countTo(el, 0, to, 0.9); }, 0.45);
        }
      });
      unlock();                                               /* start states are applied; reveal the hero */
      undo.push(function () { tl.kill(); unlock(); });

      /* ---------- 2. Views: heading eases in; blocks reveal once as you scroll ---------- */
      var pending = [];
      function reveal(list) {
        list = list.filter(function (el) { return el.dataset.mr === "p"; });
        if (!list.length) return;
        list.forEach(function (el) { el.dataset.mr = "d"; });
        gsap.to(list, { opacity: 1, y: 0, duration: 0.55, ease: E, stagger: 0.06, overwrite: "auto", clearProps: "opacity,transform" });
      }
      function release() {                                    /* leaving a view: nothing may stay hidden */
        ScrollTrigger.getAll().forEach(function (t) { t.kill(); });
        pending.forEach(function (el) {
          if (el.dataset.mr === "p") { gsap.killTweensOf(el); gsap.set(el, { clearProps: "opacity,transform" }); el.removeAttribute("data-mr"); }
        });
        pending = [];
      }
      function enterView(first) {
        release();
        var v = $(".view:not([hidden])");
        if (!v) return;
        var head = $(".vhead", v);
        if (head && !first) {
          gsap.fromTo(head, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.5, ease: E, overwrite: "auto", clearProps: "opacity,transform" });
        }
        var all = $$(SEL, v).filter(function (el) { return !el.dataset.mr; });
        var items = all.filter(function (el) { return !all.some(function (o) { return o !== el && o.contains(el); }); });
        if (!items.length) return;
        items.forEach(function (el) { el.dataset.mr = "p"; });
        pending = items.slice();
        gsap.set(items, { opacity: 0, y: 18 });               /* opacity only (no visibility) so keyboard focus still works */
        ScrollTrigger.batch(items, { start: "top 94%", once: true, onEnter: reveal });
        setTimeout(function () {                              /* safety net: anything already on screen must not stay hidden */
          reveal(items.filter(function (el) { return el.getBoundingClientRect().top < window.innerHeight * 0.98; }));
        }, 1200);
      }
      var onHash = function () { enterView(false); };         /* registered after the app's own router, so the new view is already visible */
      window.addEventListener("hashchange", onHash);
      enterView(true);
      undo.push(function () {
        window.removeEventListener("hashchange", onHash);
        release();
        $$("[data-mr]").forEach(function (el) { gsap.set(el, { clearProps: "opacity,transform" }); el.removeAttribute("data-mr"); });
      });

      /* ---------- 3. Quiz feedback: gentle pulse when right, short shake when wrong ---------- */
      var onClick = function (e) {
        var b = e.target && e.target.closest ? e.target.closest(".qopt") : null;
        if (!b) return;
        if (b.classList.contains("right")) {
          gsap.fromTo(b, { scale: 1 }, { scale: 1.03, duration: 0.18, yoyo: true, repeat: 1, ease: "power1.inOut",
            onComplete: function () { ["transform", "translate", "rotate", "scale"].forEach(function (p) { b.style.removeProperty(p); }); } });
        } else if (b.classList.contains("wrong")) {
          gsap.timeline({ defaults: { duration: 0.07, ease: "none" } })
            .to(b, { x: -5 }).to(b, { x: 5 }).to(b, { x: -3 }).to(b, { x: 0, onComplete: function () { ["transform", "translate", "rotate", "scale"].forEach(function (p) { b.style.removeProperty(p); }); } });
        }
      };
      document.addEventListener("click", onClick);
      undo.push(function () { document.removeEventListener("click", onClick); });

      return function () { undo.forEach(function (f) { try { f(); } catch (e) {} }); };
    });
  } catch (err) {
    unlock();
    if (window.console) console.warn("motion layer disabled:", err);
  }
})();
