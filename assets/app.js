/* ENCOUNTER — site behaviour (no dependencies). Copied to site/assets/ by pipeline.site build. */
(() => {
  "use strict";
  const root = document.documentElement;
  const store = {
    get(k, d) { try { const v = localStorage.getItem("enc:" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("enc:" + k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------------------------------------------------------- header on the home page */
  const header = $(".site-header");
  if (document.body.classList.contains("home") && header) {
    const onScroll = () => header.classList.toggle("scrolled", scrollY > 40);
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* ---------------------------------------------------------- reader settings */
  const prefs = { theme: "night", size: "2", width: "normal", font: "serif" };
  const SETTINGS = ["theme", "size", "width", "font"];
  function applyPrefs() {
    for (const k of SETTINGS) {
      const v = store.get(k, prefs[k]);
      if (v === prefs[k]) delete root.dataset[k]; else root.dataset[k] = v;
      $$(`[data-set="${k}"]`).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.value === String(v))));
    }
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--bg").trim() || "#070b16";
  }
  applyPrefs();
  $$("[data-set]").forEach(b => b.addEventListener("click", () => {
    store.set(b.dataset.set, b.dataset.value);
    applyPrefs();
  }));
  const panel = $("#settings"), toggle = $("#settings-toggle");
  if (panel && toggle) {
    const open = (on) => { panel.hidden = !on; toggle.setAttribute("aria-expanded", String(on)); if (on) $("button", panel)?.focus(); };
    toggle.addEventListener("click", () => open(panel.hidden));
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) { open(false); toggle.focus(); } });
    document.addEventListener("click", e => { if (!panel.hidden && !panel.contains(e.target) && !toggle.contains(e.target)) open(false); });
  }

  /* ---------------------------------------------------------- chapter page */
  const chapter = $("article.chapter");
  if (chapter) {
    const slug = chapter.dataset.slug;
    const bar = $(".read-progress i");
    const prose = $(".prose", chapter);
    const fraction = () => {
      const r = prose.getBoundingClientRect();
      const total = r.height - innerHeight * 0.6;
      return Math.min(1, Math.max(0, (-r.top + innerHeight * 0.2) / Math.max(total, 1)));
    };
    let saveTimer = 0;
    const onScroll = () => {
      const f = fraction();
      if (bar) bar.style.width = (f * 100).toFixed(2) + "%";
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const pos = store.get("pos", {});
        pos[slug] = Math.round(f * 1000) / 1000;
        store.set("pos", pos);
        store.set("last", { slug, f: pos[slug], title: chapter.dataset.title, num: chapter.dataset.num, href: location.pathname });
      }, 250);
    };
    // resume where the reader left off
    const saved = store.get("pos", {})[slug];
    const toast = $("#resume");
    if (saved > 0.03 && saved < 0.97 && !location.hash) {
      const r = prose.getBoundingClientRect();
      const total = r.height - innerHeight * 0.6;
      const y = r.top + scrollY - innerHeight * 0.2 + saved * total;
      requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }));
      if (toast) {
        toast.hidden = false;
        $("button", toast).addEventListener("click", () => { scrollTo({ top: 0, behavior: "smooth" }); toast.hidden = true; });
        setTimeout(() => { toast.hidden = true; }, 6000);
      }
    }
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    // keyboard: ← previous, → next chapter
    document.addEventListener("keydown", e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || /input|textarea|select/i.test(e.target.tagName)) return;
      const link = e.key === "ArrowLeft" ? $("a[rel=prev]") : e.key === "ArrowRight" ? $("a[rel=next]") : null;
      if (link) location.href = link.href;
    });
  }

  /* ---------------------------------------------------------- continue reading (home + contents) */
  const last = store.get("last", null);
  $$("[data-continue]").forEach(el => {
    if (!last || !last.href) return;
    const known = $$(`[data-chapter="${last.slug}"]`);
    if (!known.length) return;  // chapter no longer exists
    el.href = last.href;
    const label = $("[data-continue-label]", el);
    if (label) label.textContent = `Continue · Chapter ${last.num}`;
  });
  if (last) $$(`.toc li[data-chapter="${last.slug}"]`).forEach(li => li.classList.add("current"));

  /* ---------------------------------------------------------- YouTube players (load only on click) */
  function play(box, start = 0) {
    const id = box.dataset.youtube;
    if (!id) return;
    const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&start=${start}`;
    let frame = $("iframe", box);
    if (!frame) {
      frame = document.createElement("iframe");
      frame.title = box.dataset.title || "YouTube video";
      frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.allowFullscreen = true;
      box.replaceChildren(frame);
    }
    frame.src = src;
  }
  $$(".player[data-youtube]").forEach(box => {
    const btn = $("button", box);
    if (btn && box.dataset.youtube) btn.addEventListener("click", () => play(box));
  });
  $$("[data-seek]").forEach(b => b.addEventListener("click", () => {
    const box = document.getElementById(b.dataset.player);
    if (!box || !box.dataset.youtube) return;
    play(box, Number(b.dataset.seek));
    box.scrollIntoView({ behavior: "smooth", block: "center" });
  }));
  // /watch/#ep01 → open that episode
  if (location.hash) {
    const box = $(location.hash + " .player");
    if (box) box.scrollIntoView({ block: "center" });
  }
})();
