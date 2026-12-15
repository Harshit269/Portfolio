(() => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  /* ---------- Small spring helper (semi-implicit Euler) ---------- */
  // Drives any number of values toward targets and calls onFrame until settled.
  function createSpring(keys, { stiffness = 220, damping = 18, onFrame }) {
    const s = { running: false, last: 0 };
    keys.forEach((k) => { s[k] = 0; s["v" + k] = 0; s["t" + k] = 0; });
    function step(now) {
      const dt = Math.min(0.032, (now - s.last) / 1000);
      s.last = now;
      let settled = true;
      keys.forEach((k) => {
        const a = stiffness * (s["t" + k] - s[k]) - damping * s["v" + k];
        s["v" + k] += a * dt;
        s[k] += s["v" + k] * dt;
        if (Math.abs(s["t" + k] - s[k]) > 0.01 || Math.abs(s["v" + k]) > 0.01) settled = false;
      });
      onFrame(s);
      if (settled) { s.running = false; return; }
      requestAnimationFrame(step);
    }
    s.set = (targets) => {
      Object.entries(targets).forEach(([k, v]) => { s["t" + k] = v; });
      if (!s.running) {
        s.running = true;
        s.last = performance.now();
        requestAnimationFrame(step);
      }
    };
    return s;
  }

  /* ---------- Split hero name into letters for the entrance ---------- */
  let charIndex = 0;
  document.querySelectorAll(".hero-title .word").forEach((word) => {
    const text = word.textContent.trim();
    word.textContent = "";
    word.setAttribute("aria-hidden", "true");
    for (const ch of text) {
      const span = document.createElement("span");
      span.className = "char";
      span.textContent = ch;
      span.style.setProperty("--i", charIndex++);
      word.appendChild(span);
    }
  });

  /* ---------- Nav, timeline and contact eclipse, all driven by scroll ---------- */
  const nav = document.querySelector(".nav");
  const brandMoon = document.querySelector(".brand-moon");
  const navLinks = [...document.querySelectorAll(".nav nav a")];
  const timeline = document.querySelector(".timeline");
  const stops = [...document.querySelectorAll(".stop")];
  const contact = document.getElementById("contact");

  /* ---------- Sticker flood at the bottom ---------- */
  if (contact && window.StickerFlood) {
    const narrowScreen = window.innerWidth < 720;
    window.StickerFlood.mount(contact, { fill: narrowScreen ? 0.26 : 0.3, size: narrowScreen ? 0.12 : 0.085 });
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      scrollTicking = false;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      nav.classList.toggle("scrolled", y > 24);
      brandMoon.style.setProperty("--progress-angle", `${progress * 360}deg`);

      if (timeline) {
        const r = timeline.getBoundingClientRect();
        const anchor = window.innerHeight * 0.6;
        const p = Math.min(1, Math.max(0, (anchor - r.top) / r.height));
        timeline.style.setProperty("--p", reduceMotion ? 1 : p.toFixed(4));
        stops.forEach((stop) => {
          const sr = stop.getBoundingClientRect();
          stop.classList.toggle("lit", reduceMotion || sr.top + 12 < anchor);
        });
      }
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const sections = navLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) =>
          a.setAttribute("aria-current", a.getAttribute("href") === `#${entry.target.id}` ? "true" : "false")
        );
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => sectionObserver.observe(s));

  /* ---------- Nyx panel animates only while visible ---------- */
  const feature = document.querySelector(".feature");
  if (feature && !reduceMotion) {
    new IntersectionObserver(
      ([entry]) => feature.classList.toggle("in-view", entry.isIntersecting),
      { threshold: 0.25 }
    ).observe(feature);
  }

  if (finePointer && !reduceMotion) {
    /* ---------- Red light that trails the cursor ---------- */
    const glow = document.querySelector(".cursor-glow");
    if (glow) {
      const g = createSpring(["x", "y"], {
        stiffness: 90, damping: 16,
        onFrame: (s) => {
          glow.style.setProperty("--gx", `${s.x.toFixed(1)}px`);
          glow.style.setProperty("--gy", `${s.y.toFixed(1)}px`);
        },
      });
      let first = true;
      window.addEventListener("pointermove", (e) => {
        if (first) { g.x = e.clientX; g.y = e.clientY; first = false; }
        g.set({ x: e.clientX, y: e.clientY });
        glow.classList.add("on");
      }, { passive: true });
      document.documentElement.addEventListener("pointerleave", () => glow.classList.remove("on"));
    }

    /* ---------- Magnetic buttons ---------- */
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const s = createSpring(["x", "y"], {
        stiffness: 220, damping: 16,
        onFrame: (v) => {
          el.style.setProperty("--tx", `${v.x.toFixed(2)}px`);
          el.style.setProperty("--ty", `${v.y.toFixed(2)}px`);
        },
      });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        s.set({ x: (e.clientX - (r.left + r.width / 2)) * 0.32, y: (e.clientY - (r.top + r.height / 2)) * 0.32 });
      });
      el.addEventListener("pointerleave", () => s.set({ x: 0, y: 0 }));
    });

    /* ---------- Project cards tilt toward the cursor ---------- */
    document.querySelectorAll(".project").forEach((card) => {
      const s = createSpring(["rx", "ry"], {
        stiffness: 170, damping: 14,
        onFrame: (v) => {
          card.style.setProperty("--rx", `${v.rx.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${v.ry.toFixed(2)}deg`);
        },
      });
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
        s.set({ rx: (0.5 - py) * 9, ry: (px - 0.5) * 11 });
      });
      card.addEventListener("pointerleave", () => s.set({ rx: 0, ry: 0 }));
    });
  }

  /* ---------- Jump to a project from a moon ---------- */
  function goToProject(id) {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    target.classList.add("flash");
    setTimeout(() => target.classList.remove("flash"), 2400);
  }

  /* =====================================================================
     Glass marbles: they float over the hero, bend whatever is behind them
     like a ball lens (with a little chromatic aberration), knock into each
     other and can be dragged and thrown.
     ===================================================================== */
  (function marbles() {
    const heroEl = document.querySelector(".hero");
    const els = [...document.querySelectorAll(".marble")];
    if (!heroEl || !els.length) return;

    // True refraction needs SVG filters in backdrop-filter, which only Chromium supports.
    const brands = (navigator.userAgentData && navigator.userAgentData.brands) || [];
    const chromium = brands.some((b) => /Chromium/i.test(b.brand));
    const svgNS = "http://www.w3.org/2000/svg";
    let defs = null;
    const lensFor = new Map();

    function lensFilter(S) {
      if (lensFor.has(S)) return lensFor.get(S);
      if (!defs) {
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("width", "0");
        svg.setAttribute("height", "0");
        svg.setAttribute("aria-hidden", "true");
        svg.style.position = "absolute";
        defs = document.createElementNS(svgNS, "defs");
        svg.appendChild(defs);
        document.body.appendChild(svg);
      }
      // Displacement map: the centre samples closer in (magnified), the rim samples from outside (squeezed).
      const c = document.createElement("canvas");
      c.width = c.height = S;
      const g = c.getContext("2d");
      const img = g.createImageData(S, S);
      const r = S / 2;
      for (let py = 0; py < S; py++) {
        for (let px = 0; px < S; px++) {
          const nx = (px + 0.5 - r) / r;
          const ny = (py + 0.5 - r) / r;
          const d = Math.hypot(nx, ny);
          let vx = 0.5, vy = 0.5;
          if (d < 1) {
            const f = 0.5 + 0.8 * d * d * d;           // sample position / pixel position
            vx = 0.5 + (nx * r * (f - 1)) / S;
            vy = 0.5 + (ny * r * (f - 1)) / S;
          }
          const i = (py * S + px) * 4;
          img.data[i] = Math.round(Math.min(1, Math.max(0, vx)) * 255);
          img.data[i + 1] = Math.round(Math.min(1, Math.max(0, vy)) * 255);
          img.data[i + 2] = 128;
          img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      const url = c.toDataURL();
      const id = `lens-${S}`;
      const keep = (ch) => ({
        r: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0",
        g: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0",
        b: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0",
      })[ch];
      const f = document.createElementNS(svgNS, "filter");
      f.setAttribute("id", id);
      f.setAttribute("x", "0");
      f.setAttribute("y", "0");
      f.setAttribute("width", String(S));
      f.setAttribute("height", String(S));
      f.setAttribute("filterUnits", "userSpaceOnUse");
      f.setAttribute("color-interpolation-filters", "sRGB");
      f.innerHTML =
        `<feImage href="${url}" x="0" y="0" width="${S}" height="${S}" preserveAspectRatio="none" result="map"/>` +
        ["r", "g", "b"].map((ch, k) =>
          `<feDisplacementMap in="SourceGraphic" in2="map" scale="${(S * (1 + k * 0.07)).toFixed(1)}" xChannelSelector="R" yChannelSelector="G" result="d${ch}"/>` +
          `<feColorMatrix in="d${ch}" type="matrix" values="${keep(ch)}" result="${ch}"/>`
        ).join("") +
        `<feBlend in="r" in2="g" mode="screen" result="rg"/><feBlend in="rg" in2="b" mode="screen"/>`;
      defs.appendChild(f);
      lensFor.set(S, id);
      return id;
    }

    let W = 0, H = 0;
    const narrow = () => window.innerWidth < 720;
    const bodies = els.map((el, i) => ({ el, i, base: Number(el.dataset.size) || 100, x: 0, y: 0, vx: 0, vy: 0, r: 50, drag: false, phase: Math.random() * 10 }));

    // The hero buttons are a no-float zone, so a marble never sits over something you need to tap.
    const actionsEl = heroEl.querySelector(".hero-actions");
    let keepOut = null;
    function measureKeepOut() {
      if (!actionsEl) return;
      const h = heroEl.getBoundingClientRect();
      const r = actionsEl.getBoundingClientRect();
      keepOut = { l: r.left - h.left, t: r.top - h.top, r: r.right - h.left, b: r.bottom - h.top };
    }

    function place() {
      measureKeepOut();
      const rect = heroEl.getBoundingClientRect();
      const firstTime = W === 0;
      W = rect.width;
      H = rect.height;
      const k = narrow() ? 0.62 : 1;
      // Where they start: one over the headline's edge, one by the planet, one low between them.
      const spots = narrow()
        ? [[0.78, 0.2], [0.18, 0.62], [0.86, 0.5]]
        : [[0.5, 0.24], [0.88, 0.76], [0.4, 0.82]];
      bodies.forEach((b) => {
        const S = Math.round(b.base * k);
        b.r = S / 2;
        b.el.style.setProperty("--s", `${S}px`);
        b.el.style.display = narrow() && b.i === 2 ? "none" : "";
        if (chromium && !reduceMotion) {
          b.el.style.setProperty("--lens", `url(#${lensFilter(S)}) saturate(1.35) brightness(1.08)`);
          b.el.classList.add("refract");
        }
        if (firstTime) {
          b.x = spots[b.i][0] * W;
          b.y = spots[b.i][1] * H;
        }
        b.x = Math.min(W - b.r, Math.max(b.r, b.x));
        b.y = Math.min(H - b.r, Math.max(b.r, b.y));
        render(b);
        b.el.classList.add("ready");
      });
    }

    function render(b) {
      b.el.style.setProperty("--mx", `${(b.x - b.r).toFixed(1)}px`);
      b.el.style.setProperty("--my", `${(b.y - b.r).toFixed(1)}px`);
    }

    const ptr = { x: 0, y: 0, vx: 0, vy: 0, t: 0 };
    let running = false, last = 0, time = 0, visible = true;

    function tick(now) {
      if (!running) return;
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      time += dt;
      const active = bodies.filter((b) => b.el.style.display !== "none");
      active.forEach((b) => {
        if (b.drag) {
          b.vx += (300 * (ptr.x - b.x) - 28 * b.vx) * dt;
          b.vy += (300 * (ptr.y - b.y) - 28 * b.vy) * dt;
        } else {
          // Drift as if floating: a slow wandering push, plus drag.
          b.vx += Math.sin(time * 0.6 + b.phase) * 14 * dt;
          b.vy += Math.cos(time * 0.47 + b.phase * 1.3) * 14 * dt;
          const k = Math.exp(-0.9 * dt);
          b.vx *= k;
          b.vy *= k;
        }
        if (keepOut && !b.drag) {
          // Push out of the buttons' box, toward its nearest edge.
          const cx = Math.max(keepOut.l, Math.min(b.x, keepOut.r));
          const cy = Math.max(keepOut.t, Math.min(b.y, keepOut.b));
          let dx = b.x - cx, dy = b.y - cy;
          let d = Math.hypot(dx, dy);
          const pad = b.r + 10;
          if (d < pad) {
            if (d < 0.01) { dx = 0; dy = b.y < (keepOut.t + keepOut.b) / 2 ? -1 : 1; d = 1; }
            const push = (pad - d) * 40;
            b.vx += (dx / d) * push * dt;
            b.vy += (dy / d) * push * dt;
          }
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.7; }
        if (b.y < b.r + 70) { b.y = b.r + 70; b.vy = Math.abs(b.vy) * 0.7; }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * 0.7; }
      });
      // Elastic collisions, mass by area.
      for (let i = 0; i < active.length; i++) {
        for (let j = i + 1; j < active.length; j++) {
          const a = active[i], c = active[j];
          const dx = c.x - a.x, dy = c.y - a.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const min = a.r + c.r;
          if (d >= min) continue;
          const nx = dx / d, ny = dy / d;
          const ma = a.drag ? 1e6 : a.r * a.r, mc = c.drag ? 1e6 : c.r * c.r;
          const overlap = min - d;
          a.x -= nx * overlap * (mc / (ma + mc));
          a.y -= ny * overlap * (mc / (ma + mc));
          c.x += nx * overlap * (ma / (ma + mc));
          c.y += ny * overlap * (ma / (ma + mc));
          const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
          if (rel < 0) {
            const jImp = (-1.85 * rel) / (1 / ma + 1 / mc);
            a.vx -= (jImp / ma) * nx; a.vy -= (jImp / ma) * ny;
            c.vx += (jImp / mc) * nx; c.vy += (jImp / mc) * ny;
          }
        }
      }
      active.forEach(render);
      requestAnimationFrame(tick);
    }
    function start() {
      if (running || reduceMotion || !visible) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }

    bodies.forEach((b) => {
      b.el.addEventListener("pointerdown", (e) => {
        const rect = heroEl.getBoundingClientRect();
        ptr.x = e.clientX - rect.left;
        ptr.y = e.clientY - rect.top;
        ptr.t = performance.now();
        ptr.vx = ptr.vy = 0;
        b.drag = true;
        b.el.classList.add("grabbing");
        try { b.el.setPointerCapture(e.pointerId); } catch (_) { /* synthetic or finished pointer */ }
        e.preventDefault();
      });
      b.el.addEventListener("pointermove", (e) => {
        if (!b.drag) return;
        const rect = heroEl.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const now = performance.now();
        const dt = Math.max(1, now - ptr.t) / 1000;
        ptr.vx = ptr.vx * 0.5 + ((x - ptr.x) / dt) * 0.5;
        ptr.vy = ptr.vy * 0.5 + ((y - ptr.y) / dt) * 0.5;
        ptr.x = x;
        ptr.y = y;
        ptr.t = now;
        if (reduceMotion) { b.x = x; b.y = y; render(b); }
      });
      const drop = () => {
        if (!b.drag) return;
        b.drag = false;
        b.el.classList.remove("grabbing");
        const sp = Math.hypot(ptr.vx, ptr.vy);
        const s = sp > 2400 ? 2400 / sp : 1;
        b.vx = ptr.vx * s;
        b.vy = ptr.vy * s;
      };
      b.el.addEventListener("pointerup", drop);
      b.el.addEventListener("pointercancel", drop);
    });

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else running = false;
    }).observe(heroEl);
    window.addEventListener("resize", () => place());
    window.addEventListener("load", measureKeepOut);
    setTimeout(measureKeepOut, 2200);
    place();
    start();
  })();

  /* =====================================================================
     Hero: a red planet, four project moons and a ring of dust, all under
     Newtonian gravity. Drag and throw moons; click empty space to send a
     gravity pulse through the dust.
     ===================================================================== */
  const canvas = document.getElementById("orbit");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const hero = canvas.parentElement;

  const moons = [
    { id: "project-nyx", name: "Nyx", size: 1.0, home: 1.9, color: "#FF3B52", phase: 0.4 },
    { id: "project-visitor", name: "Face recognition", size: 0.74, home: 2.75, color: "#F4A7B1", phase: 2.6 },
    { id: "project-pulse", name: "PulseAI", size: 0.66, home: 3.55, color: "#FFFFFF", phase: 4.4 },
    { id: "project-parking", name: "Parking assistant car", size: 0.6, home: 4.3, color: "#C9283E", phase: 1.3 },
  ];

  let W = 0, H = 0, dpr = 1;
  let unit = 60;          // planet radius in px
  let GM = 1;             // gravitational parameter
  const planet = { x: 0, y: 0 };
  let stars = [];
  let dust = [];
  const pulses = [];
  const pointer = { x: -9999, y: -9999, inside: false, vx: 0, vy: 0, t: 0 };
  let dragging = null;
  let hovered = null;
  let downAt = null;
  let running = false;
  let visible = true;
  let lastTime = 0;
  let lastW = 0;

  function circularVelocity(x, y, sign = 1) {
    const dx = x - planet.x;
    const dy = y - planet.y;
    const r = Math.hypot(dx, dy) || 1;
    const v = Math.sqrt(GM / r);
    return { vx: (-dy / r) * v * sign, vy: (dx / r) * v * sign };
  }

  function seedDust() {
    const narrow = W < 720;
    const count = reduceMotion ? 160 : narrow ? 170 : 460;
    dust = Array.from({ length: count }, () => {
      // Dense band between the 2nd and 3rd moons, thinner haze elsewhere.
      const band = Math.random() < 0.65;
      const home = band ? 3.0 + (Math.random() - 0.5) * 0.7 : 1.4 + Math.random() * 3.8;
      const a = Math.random() * Math.PI * 2;
      const x = planet.x + Math.cos(a) * home * unit;
      const y = planet.y + Math.sin(a) * home * unit;
      const v = circularVelocity(x, y);
      const jitter = 1 + (Math.random() - 0.5) * 0.06;
      return {
        x, y, vx: v.vx * jitter, vy: v.vy * jitter, home,
        size: Math.random() * 1.6 + 0.9,
        alpha: Math.random() * 0.45 + 0.55,
        hue: Math.random(),
      };
    });
  }

  function layout() {
    const rect = hero.getBoundingClientRect();
    W = rect.width;
    H = rect.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const oldUnit = unit;
    const oldPlanet = { x: planet.x, y: planet.y };
    if (W < 720) {
      unit = Math.min(26, W * 0.064);
      planet.x = W * 0.5;
      planet.y = H - 24 - 135;
    } else {
      unit = Math.min(W * 0.042, H * 0.078);
      planet.x = W * 0.7;
      planet.y = H * 0.52;
    }
    // Inner orbit period of about 9 s: GM = (2π/T)^2 r^3
    GM = Math.pow((2 * Math.PI) / 9, 2) * Math.pow(moons[0].home * unit, 3);

    const firstRun = moons[0].x === undefined;
    moons.forEach((m) => {
      m.radius = Math.max(5, unit * 0.42 * m.size);
      m.trail = [];
      if (firstRun) {
        const r = m.home * unit;
        m.x = planet.x + Math.cos(m.phase) * r;
        m.y = planet.y + Math.sin(m.phase) * r;
        Object.assign(m, circularVelocity(m.x, m.y));
      } else {
        const s = unit / oldUnit;
        m.x = planet.x + (m.x - oldPlanet.x) * s;
        m.y = planet.y + (m.y - oldPlanet.y) * s;
        m.vx *= Math.sqrt(s);
        m.vy *= Math.sqrt(s);
      }
    });

    // Mobile browsers resize when the address bar moves; only reseed on a width change.
    if (W !== lastW) {
      lastW = W;
      seedDust();
      const count = Math.round((W * H) / 8000);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 1.1 + 0.2,
        a: Math.random() * 0.5 + 0.1,
        tw: Math.random() * Math.PI * 2,
        depth: Math.random() * 0.8 + 0.2,
        red: Math.random() < 0.18,
      }));
    }
  }

  function gravity(b, dt, cursorScale) {
    const dx = planet.x - b.x;
    const dy = planet.y - b.y;
    const r2 = dx * dx + dy * dy;
    const r = Math.sqrt(r2) || 1;
    const g = GM / (r2 + (unit * 0.6) ** 2);
    let ax = (dx / r) * g;
    let ay = (dy / r) * g;
    if (pointer.inside && !dragging && cursorScale) {
      const cx = pointer.x - b.x;
      const cy = pointer.y - b.y;
      const c2 = cx * cx + cy * cy + (unit * 1.2) ** 2;
      const cr = Math.sqrt(c2);
      const cg = (GM * cursorScale) / c2;
      ax += (cx / cr) * cg;
      ay += (cy / cr) * cg;
    }
    b.vx += ax * dt;
    b.vy += ay * dt;
    return { dx, dy, r };
  }

  // Ease a body back toward a circular orbit at its home radius.
  function stationKeep(b, info, dt, rate, radialGain) {
    const { dx, dy, r } = info;
    const vCirc = Math.sqrt(GM / Math.max(r, unit));
    const fix = (r - b.home * unit) * radialGain;
    const wantVx = (dy / r) * vCirc + (dx / r) * fix;
    const wantVy = (-dx / r) * vCirc + (dy / r) * fix;
    const k = 1 - Math.exp(-rate * dt);
    b.vx += (wantVx - b.vx) * k;
    b.vy += (wantVy - b.vy) * k;
  }

  function physics(dt) {
    // Moons
    moons.forEach((m) => {
      if (m === dragging) {
        m.vx += (260 * (pointer.x - m.x) - 26 * m.vx) * dt;
        m.vy += (260 * (pointer.y - m.y) - 26 * m.vy) * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        return;
      }
      const info = gravity(m, dt, 0.035);
      moons.forEach((o) => {
        if (o === m) return;
        const ox = m.x - o.x;
        const oy = m.y - o.y;
        const d2 = ox * ox + oy * oy;
        const min = (m.radius + o.radius) * 2.2;
        if (d2 < min * min && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = ((min - d) / min) * 900;
          m.vx += (ox / d) * push * dt;
          m.vy += (oy / d) * push * dt;
        }
      });
      stationKeep(m, info, dt, 0.55, 0.9);
      m.x += m.vx * dt;
      m.y += m.vy * dt;

      // Bounce off the planet and the hero's edges.
      const nx = m.x - planet.x;
      const ny = m.y - planet.y;
      const nr = Math.hypot(nx, ny) || 1;
      const minR = unit + m.radius + 2;
      if (nr < minR) {
        m.x = planet.x + (nx / nr) * minR;
        m.y = planet.y + (ny / nr) * minR;
        const vn = (m.vx * nx + m.vy * ny) / nr;
        if (vn < 0) { m.vx -= 1.6 * vn * (nx / nr); m.vy -= 1.6 * vn * (ny / nr); }
      }
      const pad = m.radius;
      if (m.x < pad) { m.x = pad; m.vx = Math.abs(m.vx) * 0.6; }
      if (m.x > W - pad) { m.x = W - pad; m.vx = -Math.abs(m.vx) * 0.6; }
      if (m.y < pad) { m.y = pad; m.vy = Math.abs(m.vy) * 0.6; }
      if (m.y > H - pad) { m.y = H - pad; m.vy = -Math.abs(m.vy) * 0.6; }
    });

    // Dust: same gravity, a stronger pull from the cursor, and moons plough through it.
    const scale = unit / 60;
    const activePulses = pulses.filter((p) => p.age < 0.35);
    dust.forEach((p) => {
      const info = gravity(p, dt, 0.09);
      moons.forEach((m) => {
        const ox = p.x - m.x;
        const oy = p.y - m.y;
        const reach = m.radius * 3.2;
        const d2 = ox * ox + oy * oy;
        if (d2 < reach * reach && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const push = (1 - d / reach) * 5200 * scale;
          p.vx += (ox / d) * push * dt;
          p.vy += (oy / d) * push * dt;
        }
      });
      activePulses.forEach((pulse) => {
        const ox = p.x - pulse.x;
        const oy = p.y - pulse.y;
        const d = Math.hypot(ox, oy) || 1;
        const reach = unit * 5;
        if (d < reach) {
          const push = (1 - d / reach) * 14000 * scale;
          p.vx += (ox / d) * push * dt;
          p.vy += (oy / d) * push * dt;
        }
      });
      stationKeep(p, info, dt, 0.22, 0.5);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // Anything that falls into the planet re-forms on its orbit.
      if (info.r < unit * 0.9) {
        const a = Math.random() * Math.PI * 2;
        p.x = planet.x + Math.cos(a) * p.home * unit;
        p.y = planet.y + Math.sin(a) * p.home * unit;
        Object.assign(p, circularVelocity(p.x, p.y));
      }
    });
  }

  /* ---------- Drawing ---------- */
  function drawPlanet(time) {
    const { x, y } = planet;
    const R = unit;

    // Atmosphere
    const glow = ctx.createRadialGradient(x, y, R * 0.85, x, y, R * 3.6);
    glow.addColorStop(0, "rgba(232, 41, 63, 0.32)");
    glow.addColorStop(0.4, "rgba(163, 20, 44, 0.10)");
    glow.addColorStop(1, "rgba(163, 20, 44, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, R * 3.6, 0, Math.PI * 2);
    ctx.fill();

    // Sphere, lit from the upper left
    const body = ctx.createRadialGradient(x - R * 0.38, y - R * 0.42, R * 0.05, x, y, R);
    body.addColorStop(0, "#FF6B7C");
    body.addColorStop(0.28, "#C21E36");
    body.addColorStop(0.68, "#5A0B18");
    body.addColorStop(1, "#16040A");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fill();

    // Slowly drifting cloud bands
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.clip();
    const drift = reduceMotion ? 0 : time * 0.00002;
    for (let i = 0; i < 6; i++) {
      const by = y - R + ((i + 0.5) / 6) * 2 * R;
      const off = Math.sin(drift * 6 + i * 1.7) * R * 0.25;
      ctx.fillStyle = i % 2 ? "rgba(255, 140, 150, 0.04)" : "rgba(20, 2, 6, 0.10)";
      ctx.beginPath();
      ctx.ellipse(x + off, by, R * 1.3, R * 0.09 + (i % 3) * R * 0.03, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Rim light on the upper right edge
    const rim = ctx.createLinearGradient(x - R, y + R, x + R, y - R);
    rim.addColorStop(0, "rgba(255, 120, 135, 0)");
    rim.addColorStop(0.6, "rgba(255, 120, 135, 0.15)");
    rim.addColorStop(1, "rgba(255, 170, 180, 0.95)");
    ctx.save();
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.shadowColor = "rgba(232, 41, 63, 0.9)";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(x, y, R - 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMoon(m) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 1; i < m.trail.length; i++) {
      const a = i / m.trail.length;
      ctx.strokeStyle = `rgba(232, 41, 63, ${a * 0.45})`;
      ctx.lineWidth = Math.max(0.6, m.radius * 0.5 * a);
      ctx.beginPath();
      ctx.moveTo(m.trail[i - 1][0], m.trail[i - 1][1]);
      ctx.lineTo(m.trail[i][0], m.trail[i][1]);
      ctx.stroke();
    }
    ctx.restore();

    const hot = m === hovered || m === dragging;
    const R = m.radius * (hot ? 1.25 : 1);
    ctx.save();
    ctx.shadowColor = m.color;
    ctx.shadowBlur = hot ? 28 : 16;
    const body = ctx.createRadialGradient(m.x - R * 0.35, m.y - R * 0.35, R * 0.1, m.x, m.y, R);
    body.addColorStop(0, "#FFFFFF");
    body.addColorStop(0.4, m.color);
    body.addColorStop(1, "#3A0710");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(m.x, m.y, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (hot) {
      ctx.strokeStyle = "rgba(255, 150, 160, 0.8)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(m.x, m.y, R + 7, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = `600 14px "Bricolage Grotesque", system-ui, sans-serif`;
      const tw = ctx.measureText(m.name).width;
      let bx = m.x + R + 14;
      if (bx + tw + 22 > W) bx = m.x - R - 14 - tw - 22;
      const by = m.y - 15;
      ctx.fillStyle = "rgba(14, 5, 7, 0.92)";
      ctx.strokeStyle = "rgba(232, 41, 63, 0.6)";
      roundRect(bx, by, tw + 22, 30, 15);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(m.name, bx + 11, by + 20);
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);

    // Stars, with a little pointer parallax
    const ox = pointer.inside ? (pointer.x - W / 2) * -0.012 : 0;
    const oy = pointer.inside ? (pointer.y - H / 2) * -0.012 : 0;
    stars.forEach((s) => {
      const tw = reduceMotion ? 1 : 0.7 + 0.3 * Math.sin(time * 0.0012 + s.tw);
      ctx.fillStyle = s.red ? `rgba(255, 110, 125, ${s.a * tw})` : `rgba(255, 240, 242, ${s.a * tw})`;
      ctx.beginPath();
      ctx.arc(s.x + ox * s.depth, s.y + oy * s.depth, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Orbit guides
    ctx.setLineDash([2, 7]);
    ctx.lineWidth = 1;
    moons.forEach((m, i) => {
      ctx.strokeStyle = i === 0 ? "rgba(232, 41, 63, 0.6)" : "rgba(255, 200, 205, 0.26)";
      ctx.beginPath();
      ctx.arc(planet.x, planet.y, m.home * unit, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Gravity pulse rings
    pulses.forEach((p) => {
      const k = p.age / 0.9;
      ctx.strokeStyle = `rgba(255, 110, 125, ${(1 - k) * 0.7})`;
      ctx.lineWidth = 2 * (1 - k) + 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8 + k * unit * 5.5, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Dust behind the planet, then the planet, then dust in front (by y, for depth)
    const behind = (b) => b.y < planet.y;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const drawDust = (filter) => {
      dust.forEach((p) => {
        if (filter(p) === false) return;
        const speed = Math.hypot(p.vx, p.vy);
        const heat = Math.min(1, speed / (Math.sqrt(GM / unit) * 1.3));
        const g = Math.round(90 + 120 * (1 - p.hue) * (1 - heat));
        ctx.fillStyle = `rgba(255, ${g}, ${g + 10}, ${p.alpha})`;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      });
    };
    drawDust((p) => behind(p));
    ctx.restore();

    moons.filter(behind).forEach(drawMoon);
    drawPlanet(time);

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    drawDust((p) => !behind(p));
    ctx.restore();
    moons.filter((m) => !behind(m)).forEach(drawMoon);
  }

  function frame(time) {
    if (!running) return;
    const dt = Math.min(0.033, (time - lastTime) / 1000 || 0.016);
    lastTime = time;
    for (let i = 0; i < 4; i++) physics(dt / 4);
    for (let i = pulses.length - 1; i >= 0; i--) {
      pulses[i].age += dt;
      if (pulses[i].age > 0.9) pulses.splice(i, 1);
    }
    moons.forEach((m) => {
      m.trail.push([m.x, m.y]);
      if (m.trail.length > 28) m.trail.shift();
    });
    draw(time);
    requestAnimationFrame(frame);
  }

  function start() {
    if (running || reduceMotion || !visible || document.hidden) return;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(frame);
  }
  function stop() { running = false; }

  /* ---------- Pointer interaction ---------- */
  function localPoint(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function moonAt(x, y) {
    let best = null;
    let bestD = Infinity;
    moons.forEach((m) => {
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < m.radius + (finePointer ? 14 : 22) && d < bestD) { best = m; bestD = d; }
    });
    return best;
  }

  hero.addEventListener("pointermove", (e) => {
    const p = localPoint(e);
    const now = performance.now();
    const dtp = Math.max(1, now - pointer.t) / 1000;
    pointer.vx = (p.x - pointer.x) / dtp;
    pointer.vy = (p.y - pointer.y) / dtp;
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.t = now;
    pointer.inside = true;
    if (!dragging) {
      hovered = e.target.closest("a, button, .marble") ? null : moonAt(p.x, p.y);
      hero.style.cursor = hovered ? "grab" : "";
    }
    if (reduceMotion) draw(now);
  });
  hero.addEventListener("pointerleave", () => {
    pointer.inside = false;
    if (!dragging) { hovered = null; hero.style.cursor = ""; }
  });
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, .marble")) return;
    const p = localPoint(e);
    const m = moonAt(p.x, p.y);
    if (!m) {
      // Empty space: send a gravity pulse through the dust.
      if (!reduceMotion && Math.hypot(p.x - planet.x, p.y - planet.y) < unit * 7) {
        pulses.push({ x: p.x, y: p.y, age: 0 });
      }
      return;
    }
    e.preventDefault();
    dragging = m;
    hovered = m;
    downAt = { x: p.x, y: p.y, t: performance.now() };
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
    try { hero.setPointerCapture(e.pointerId); } catch (_) { /* synthetic or finished pointer */ }
    hero.style.cursor = "grabbing";
  });
  function release(e) {
    if (!dragging) return;
    const m = dragging;
    dragging = null;
    hero.style.cursor = "";
    if (hero.hasPointerCapture(e.pointerId)) hero.releasePointerCapture(e.pointerId);
    const p = localPoint(e);
    const moved = downAt ? Math.hypot(p.x - downAt.x, p.y - downAt.y) : 99;
    const quick = downAt ? performance.now() - downAt.t < 350 : false;
    if (moved < 6 && quick) {
      goToProject(m.id);
      return;
    }
    // Throw with the flick velocity, capped so it can't escape forever.
    const cap = Math.sqrt(GM / unit) * 2.2;
    const speed = Math.hypot(pointer.vx, pointer.vy);
    const s = speed > cap ? cap / speed : 1;
    m.vx = pointer.vx * s;
    m.vy = pointer.vy * s;
    pulses.push({ x: m.x, y: m.y, age: 0.3 });
  }
  hero.addEventListener("pointerup", release);
  hero.addEventListener("pointercancel", release);

  /* ---------- Lifecycle ---------- */
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    visible ? start() : stop();
  }).observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      layout();
      if (reduceMotion) draw(performance.now());
    }, 120);
  });

  layout();
  if (reduceMotion) {
    draw(0);
    if (document.fonts) document.fonts.ready.then(() => draw(0));
  } else {
    start();
  }
})();
