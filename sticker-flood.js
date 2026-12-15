/*
 * Sticker flood: a screen that fills with a liquid made of stickers. As it comes into view the stickers pour
 * from the middle into a mound that runs out across the floor, races up both walls and crashes back into a pool,
 * all from the physics alone (a particle fluid using double density relaxation). The pointer is a solid ball
 * moving through it; press and hold to pour stickers from the pointer.
 *
 * Plain-JavaScript port of the StickerFlood React component, with a sticker sheet drawn for Harshit's work:
 * Python, Android, Nyx, computer vision, ML, hardware, networking and the rest.
 */
(() => {
  "use strict";

  const O = `stroke="#121212" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"`;
  // Thick outline under a coloured stroke, for line icons that still need a sticker edge.
  const line = (d, color, w = 6) =>
    `<path d="${d}" fill="none" stroke="#121212" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const face = (cx, cy, s = 1) =>
    `<ellipse cx="${cx - 9 * s}" cy="${cy - 4 * s}" rx="${3.2 * s}" ry="${4.6 * s}" fill="#121212"/><ellipse cx="${cx + 9 * s}" cy="${cy - 4 * s}" rx="${3.2 * s}" ry="${4.6 * s}" fill="#121212"/><path d="M${cx - 12 * s} ${cy + 6 * s} Q${cx} ${cy + 17 * s} ${cx + 12 * s} ${cy + 6 * s}" fill="none" ${O}/>`;

  const RED = "#E8293F";
  const CRIMSON = "#A3142C";
  const ROSE = "#F4A7B1";
  const INK = "#2A2A2E";
  const PY_SNAKE = "M49 12c-18 0-21 6-21 14v9h22v4H22c-9 0-14 7-14 18s5 18 13 18h6V64c0-8 6-14 14-14h20c7 0 12-5 12-12V26c0-8-7-14-24-14z";

  const art = {
    // Languages and platforms
    python: `<path d="${PY_SNAKE}" fill="#3B77A8" ${O}/><circle cx="38" cy="22" r="3.6" fill="#fff"/><g transform="rotate(180 50 50)"><path d="${PY_SNAKE}" fill="#FFD43B" ${O}/><circle cx="38" cy="22" r="3.6" fill="#fff"/></g>`,
    android: `<path d="M31 28l-7-12M69 28l7-12" ${O}/><path d="M16 64a34 34 0 0 1 68 0z" fill="#3DDC84" ${O}/><circle cx="36" cy="48" r="4.6" fill="#fff"/><circle cx="64" cy="48" r="4.6" fill="#fff"/><rect x="16" y="69" width="68" height="17" rx="6" fill="#3DDC84" ${O}/>`,
    code: `<rect x="10" y="18" width="80" height="64" rx="16" fill="${INK}" ${O}/><path d="M38 36L24 50l14 14M62 36l14 14-14 14" fill="none" stroke="${ROSE}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M55 31L45 69" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>`,
    terminal: `<rect x="8" y="16" width="84" height="68" rx="8" fill="#121212"/><rect x="8" y="16" width="84" height="15" rx="7" fill="#3a3a40"/><circle cx="19" cy="23.5" r="3.2" fill="${RED}"/><circle cx="29" cy="23.5" r="3.2" fill="#FFC83D"/><circle cx="39" cy="23.5" r="3.2" fill="#3DDC84"/><path d="M22 46l12 9-12 9" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M42 66h22" stroke="${RED}" stroke-width="5" stroke-linecap="round"/><rect x="8" y="16" width="84" height="68" rx="8" fill="none" ${O}/>`,
    git: `${line("M32 24v52M32 62c0-16 36-12 36-30", ROSE, 5)}<circle cx="32" cy="22" r="9" fill="${RED}" ${O}/><circle cx="32" cy="78" r="9" fill="${RED}" ${O}/><circle cx="68" cy="30" r="9" fill="#fff" ${O}/>`,

    // Nyx: the laptop, the phone and the moon between them
    laptop: `<rect x="16" y="20" width="68" height="48" rx="5" fill="${INK}" ${O}/><rect x="22" y="26" width="56" height="36" rx="2" fill="#120608"/><circle cx="48" cy="44" r="11" fill="${RED}"/><circle cx="44" cy="40" r="3" fill="#ff8a98"/><circle cx="67" cy="34" r="3.2" fill="${ROSE}"/><path d="M6 72h88l-7 9H13z" fill="#d9d9de" ${O}/>`,
    phone: `<rect x="29" y="8" width="42" height="84" rx="10" fill="${INK}" ${O}/><rect x="34" y="17" width="32" height="64" rx="4" fill="#FFF1E6"/><rect x="37" y="24" width="26" height="13" rx="5" fill="${RED}"/><circle cx="43" cy="30.5" r="3" fill="#fff"/><rect x="37" y="43" width="19" height="4.5" rx="2" fill="${CRIMSON}"/><rect x="37" y="52" width="23" height="4.5" rx="2" fill="${ROSE}"/><circle cx="50" cy="87" r="2" fill="#fff"/>`,
    moon: `<path d="M62 10a40 40 0 1 0 28 62 32 32 0 1 1-28-62z" fill="${RED}" ${O}/><path d="M30 48q5 4 10 0M50 50q5 4 10 0" fill="none" ${O}/><path d="M38 64q6 5 12 0" fill="none" ${O}/><path d="M80 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff" ${O}/>`,
    planet: `<circle cx="50" cy="50" r="26" fill="${RED}" ${O}/><path d="M12 62c-6-8 18-22 40-28s46-6 48 4c1 6-9 13-24 19" fill="none" stroke="#121212" stroke-width="10" stroke-linecap="round"/><path d="M12 62c-6-8 18-22 40-28s46-6 48 4c1 6-9 13-24 19" fill="none" stroke="${ROSE}" stroke-width="5" stroke-linecap="round"/><path d="M76 57c-14 6-40 12-56 9" fill="none" stroke="#121212" stroke-width="10" stroke-linecap="round"/><path d="M76 57c-14 6-40 12-56 9" fill="none" stroke="${ROSE}" stroke-width="5" stroke-linecap="round"/><circle cx="40" cy="40" r="4" fill="#fff" opacity=".7"/>`,
    wifi: `${line("M16 46a48 48 0 0 1 68 0", RED, 7)}${line("M29 59a29 29 0 0 1 42 0", RED, 7)}<circle cx="50" cy="74" r="8" fill="${RED}" ${O}/>`,
    bluetooth: `<rect x="23" y="8" width="54" height="84" rx="27" fill="#2F6BFF" ${O}/><path d="M37 35l26 26-13 12V27l13 12-26 26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    lock: `${line("M34 44V32a16 16 0 0 1 32 0v12", "#c9c9cf", 6)}<rect x="22" y="42" width="56" height="44" rx="8" fill="#FFC83D" ${O}/><circle cx="50" cy="60" r="6" fill="#121212"/><path d="M50 62v12" stroke="#121212" stroke-width="5" stroke-linecap="round"/>`,

    // Computer vision and machine learning
    facescan: `<circle cx="50" cy="50" r="24" fill="#FFD7B8" ${O}/>${face(50, 50, 0.75)}${line("M12 32V12h20M68 12h20v20M88 68v20H68M32 88H12V68", RED, 6)}`,
    eye: `<path d="M6 50C20 24 80 24 94 50 80 76 20 76 6 50z" fill="#fff" ${O}/><circle cx="50" cy="50" r="17" fill="${RED}" ${O}/><circle cx="50" cy="50" r="7" fill="#121212"/><circle cx="56" cy="44" r="3.5" fill="#fff"/>`,
    brain: `<path d="M50 18c-6-6-18-4-20 4-10 0-16 10-12 18-8 6-6 18 2 22 0 10 12 16 20 10 4 6 10 6 10 0z" fill="${ROSE}" ${O}/><path d="M50 18c6-6 18-4 20 4 10 0 16 10 12 18 8 6 6 18-2 22 0 10-12 16-20 10-4 6-10 6-10 0z" fill="${ROSE}" ${O}/><path d="M30 40c6 0 8 6 14 4M26 58c6-2 10 2 14 0M70 40c-6 0-8 6-14 4M74 58c-6-2-10 2-14 0" fill="none" ${O}/>`,
    neural: `<path d="M22 30L50 18M22 30L50 50M22 30L50 82M22 70L50 18M22 70L50 50M22 70L50 82M50 18L80 50M50 50L80 50M50 82L80 50" stroke="#121212" stroke-width="3.2"/><circle cx="22" cy="30" r="9" fill="#fff" ${O}/><circle cx="22" cy="70" r="9" fill="#fff" ${O}/><circle cx="50" cy="18" r="9" fill="${ROSE}" ${O}/><circle cx="50" cy="50" r="9" fill="${ROSE}" ${O}/><circle cx="50" cy="82" r="9" fill="${ROSE}" ${O}/><circle cx="80" cy="50" r="10" fill="${RED}" ${O}/>`,
    pulse: `<path d="M14 20h72a6 6 0 0 1 6 6v38a6 6 0 0 1-6 6H44L28 84V70H14a6 6 0 0 1-6-6V26a6 6 0 0 1 6-6z" fill="#fff" ${O}/><path d="M17 46h16l6-13 8 25 7-17 5 5h23" fill="none" stroke="${RED}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`,
    database: `<path d="M22 26v48c0 8 56 8 56 0V26" fill="${CRIMSON}" ${O}/><ellipse cx="50" cy="26" rx="28" ry="9" fill="${RED}" ${O}/><path d="M22 42c0 8 56 8 56 0M22 58c0 8 56 8 56 0" fill="none" ${O}/>`,

    // Hardware: the parking assistant car and the boards behind it
    car: `<path d="M16 66V54l10-17h34l14 14h10c4 0 6 3 6 6v9z" fill="${RED}" ${O}/><path d="M31 41h11v10H25zM48 41h10l9 10H48z" fill="#ffd9de" ${O}/><circle cx="32" cy="68" r="9" fill="${INK}" ${O}/><circle cx="72" cy="68" r="9" fill="${INK}" ${O}/><circle cx="32" cy="68" r="3" fill="#fff"/><circle cx="72" cy="68" r="3" fill="#fff"/><path d="M8 48c-3 6-3 12 0 18M1 42c-5 10-5 20 0 30" fill="none" stroke="#121212" stroke-width="3.5" stroke-linecap="round"/>`,
    chip: `<path d="M34 24V12M50 24V12M66 24V12M34 76v12M50 76v12M66 76v12M24 34H12M24 50H12M24 66H12M76 34h12M76 50h12M76 66h12" ${O}/><rect x="24" y="24" width="52" height="52" rx="6" fill="${INK}" ${O}/><rect x="36" y="36" width="28" height="28" rx="4" fill="${RED}"/><circle cx="31" cy="31" r="2.5" fill="#fff"/>`,
    bolt: `<path d="M59 8L23 56h22l-8 36 40-52H55l10-32z" fill="#FFE14D" ${O}/>`,

    // The rest of him
    bug: `<path d="M42 16l-6-8M58 16l6-8" ${O}/><circle cx="50" cy="25" r="11" fill="#121212" ${O}/><ellipse cx="50" cy="58" rx="30" ry="31" fill="${RED}" ${O}/><path d="M50 28v60" ${O}/><circle cx="36" cy="50" r="6" fill="#121212"/><circle cx="64" cy="50" r="6" fill="#121212"/><circle cx="38" cy="72" r="5" fill="#121212"/><circle cx="62" cy="72" r="5" fill="#121212"/>`,
    coffee: `<path d="M36 8c-4 6 4 10 0 16M50 6c-4 6 4 10 0 16" fill="none" stroke="#121212" stroke-width="3.5" stroke-linecap="round"/><path d="M72 42h6a10 10 0 0 1 0 20h-7" fill="none" stroke="#121212" stroke-width="6" stroke-linecap="round"/><path d="M20 32h52v32c0 12-10 20-22 20h-8c-12 0-22-8-22-20z" fill="#fff" ${O}/><path d="M23 39h46" stroke="#6b3a24" stroke-width="6"/><path d="M46 70c-8-5-10-9-8-12s6-2 8 1c2-3 6-4 8-1s0 7-8 12z" fill="${RED}"/>`,
    gradcap: `<path d="M24 48v18c0 8 52 8 52 0V48L50 60z" fill="${INK}" ${O}/><path d="M50 18L6 38l44 20 44-20z" fill="#3a3a40" ${O}/><path d="M86 42v20" ${O}/><circle cx="86" cy="67" r="5.5" fill="${RED}" ${O}/>`,
    gamepad: `<path d="M24 32h52c12 0 18 12 18 28 0 14-10 20-18 12l-8-8H32l-8 8c-8 8-18 2-18-12 0-16 6-28 18-28z" fill="${RED}" ${O}/><path d="M28 44v14M21 51h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="68" cy="46" r="4.5" fill="#fff"/><circle cx="77" cy="55" r="4.5" fill="#fff"/>`,
    heart: `<path d="M50 86C20 66 9 47 17 30c8-15 26-14 33 1 7-15 25-16 33-1 8 17-3 36-33 56z" fill="${RED}" ${O}/><path d="M28 32c4-5 10-5 13 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    sparkle: `<path d="M50 6c4 26 18 40 44 44-26 4-40 18-44 44-4-26-18-40-44-44 26-4 40-18 44-44z" fill="${ROSE}" ${O}/><path d="M50 30c2 10 8 16 18 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
  };
  const stickerNames = Object.keys(art);

  /* One sticker cut out with a white border and a soft shadow, as a data URL. lift: 1 floats, 0.5 is stuck down. */
  function sticker(name, lift = 1) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 124 124" width="248" height="248"><defs><filter id="cut" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="5.5" result="edge"/><feFlood flood-color="#ffffff"/><feComposite in2="edge" operator="in" result="border"/><feGaussianBlur in="edge" stdDeviation="${3.5 * lift}"/><feOffset dy="${4 * lift}" result="blur"/><feFlood flood-color="#000000" flood-opacity="${0.45 * lift}"/><feComposite in2="blur" operator="in" result="shadow"/><feMerge><feMergeNode in="shadow"/><feMergeNode in="border"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#cut)">${art[name]}</g></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  const VERT = `#version 300 es
in vec2 aCorner;
in vec4 aItem;
in float aScale;
uniform vec2 uView;
uniform float uHalf;
uniform vec2 uGrid;
out vec2 vUv;
void main() {
  float c = cos(aItem.z), s = sin(aItem.z);
  vec2 p = aCorner * uHalf * aScale;
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  vec2 at = aItem.xy + p;
  float col = mod(aItem.w, uGrid.x);
  float row = floor(aItem.w / uGrid.x);
  vUv = (vec2(col, row) + aCorner * 0.5 + 0.5) / uGrid;
  gl_Position = vec4(at.x / uView.x * 2.0 - 1.0, 1.0 - at.y / uView.y * 2.0, 0.0, 1.0);
}`;
  const FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uAtlas;
out vec4 o;
void main() { o = texture(uAtlas, vUv); }`;

  /**
   * Mount the flood on `host` (a positioned element). Pointer events are read from `host`, so content layered
   * above the canvas inside it stays clickable. Options: fill (share of the screen covered, 0..1), size (sticker
   * size as a share of the shorter side), stickers (names), ignore (selector whose presses don't start a pour).
   */
  function mount(host, { fill = 0.3, size = 0.085, stickers = stickerNames, ignore = "a, button" } = {}) {
    const el = document.createElement("canvas");
    el.className = "flood-canvas";
    el.setAttribute("aria-hidden", "true");
    host.appendChild(el);
    const gl = el.getContext("webgl2", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) { el.remove(); return null; }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const list = stickers.filter((n) => stickerNames.includes(n));

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("Sticker flood shader:", gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "aCorner");
    gl.bindAttribLocation(prog, 1, "aItem");
    gl.bindAttribLocation(prog, 2, "aScale");
    gl.linkProgram(prog);
    const u = Object.fromEntries(["uView", "uHalf", "uGrid", "uAtlas"].map((k) => [k, gl.getUniformLocation(prog, k)]));
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const itemBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, itemBuf);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
    gl.vertexAttribDivisor(2, 1);

    // Sticker atlas
    const atlas = gl.createTexture();
    const gridCols = Math.max(1, Math.ceil(Math.sqrt(list.length)));
    const gridRows = Math.max(1, Math.ceil(list.length / gridCols));
    const images = list.map((name) => {
      const img = new Image();
      img.decoding = "async";
      img.src = sticker(name, 0.7);
      return img;
    });
    let ready = false;
    const paintAtlas = () => {
      const cellPx = Math.ceil(half * 2 * dpr);
      const c = document.createElement("canvas");
      c.width = cellPx * gridCols;
      c.height = cellPx * gridRows;
      const g = c.getContext("2d");
      images.forEach((img, i) => {
        if (img.complete && img.naturalWidth) g.drawImage(img, (i % gridCols) * cellPx, Math.floor(i / gridCols) * cellPx, cellPx, cellPx);
      });
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      ready = true;
    };

    let W = 0, H = 0, dpr = 1, half = 6, gap = 18, lo = 6, h = 43, rest = 1, n = 0;
    let x, y, vx, vy, xp, yp, ang, spin, kind, crowd, age, leaving, laneOf, bx, by, draw;
    let poured = 0, pouring = false, cols = 1, rows = 1;
    let count, start, sorted, home;
    const nb = new Int32Array(256), nw = new Float32Array(256), nx = new Float32Array(256), ny = new Float32Array(256), nd = new Float32Array(256);

    const STEP = 1 / 120;
    const G = 5200 * STEP * STEP;
    const K = 0.04, KN = 0.12, PULL = 0.6, VISC = 0.12, POUR = 0.7;
    const FRESH = 0.35 / STEP, GROW = 0.6 / STEP, HOLD = 4, LINES = 4, FAN = 0.42, SPOUT_V = 420, LEAVE = 0.2 / STEP;

    const layout = () => {
      W = host.clientWidth;
      H = host.clientHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      el.width = Math.max(1, Math.round(W * dpr));
      el.height = Math.max(1, Math.round(H * dpr));
      const sz = Math.max(34, Math.min(W, H) * size);
      half = sz * 0.62;
      gap = sz * 0.86;
      lo = sz * 0.5;
      h = gap * 2.4;
      rest = 0;
      for (let a = -4; a <= 4; a++)
        for (let b = -4; b <= 4; b++) {
          const q = Math.hypot((a + (b % 2) * 0.5) * gap, b * gap * 0.866) / h;
          if (q > 0 && q < 1) rest += (1 - q) ** 2;
        }
      n = Math.min(600, Math.floor((W * H * fill) / (gap * gap * 0.866)));
      cols = Math.ceil(W / h) + 1;
      rows = Math.ceil(H / h) + 1;
      count = new Int32Array(cols * rows);
      start = new Int32Array(cols * rows + 1);
      sorted = new Int32Array(n);
      home = new Int32Array(n);
      x = new Float32Array(n); y = new Float32Array(n);
      vx = new Float32Array(n); vy = new Float32Array(n);
      xp = new Float32Array(n); yp = new Float32Array(n);
      ang = new Float32Array(n); spin = new Float32Array(n);
      kind = new Float32Array(n); crowd = new Float32Array(n);
      age = new Float32Array(n).fill(1e6);
      leaving = new Float32Array(n); laneOf = new Float32Array(n);
      bx = new Float32Array(n); by = new Float32Array(n);
      draw = new Float32Array(n * 5);
      for (let i = 0; i < n; i++) {
        ang[i] = Math.random() * Math.PI * 2;
        kind[i] = (i * 7) % list.length;
      }
      if (reduced) {
        const per = Math.max(1, Math.floor((W - gap * 0.5) / gap));
        for (let i = 0; i < n; i++) {
          const row = Math.floor(i / per);
          x[i] = xp[i] = Math.min(W - lo, lo + (i % per) * gap + (row % 2) * gap * 0.5);
          y[i] = yp[i] = H - lo - row * gap * 0.866;
        }
        poured = n;
      } else poured = 0;
      gl.bindBuffer(gl.ARRAY_BUFFER, itemBuf);
      gl.bufferData(gl.ARRAY_BUFFER, draw.byteLength, gl.DYNAMIC_DRAW);
      if (images.every((img) => img.complete)) paintAtlas();
    };

    const pourSome = () => {
      const each = Math.max(1, Math.round(n / (POUR / STEP)));
      for (let k = 0; k < each && poured < n; k++) {
        const i = poured++;
        x[i] = xp[i] = W / 2 + (Math.random() - 0.5) * gap * 0.3;
        y[i] = yp[i] = H * 0.7 + (Math.random() - 0.5) * gap * 0.3;
        vx[i] = vy[i] = 0;
        age[i] = 0;
      }
    };

    const pointer = { x: -9999, y: -9999, lx: -9999, ly: -9999, on: false };
    let holding = false;
    let held = 0;
    const holdPour = () => {
      held++;
      for (let lane = 0; lane < LINES; lane++) {
        const every = Math.max(HOLD, Math.round(LINES / STEP / (n * 0.25)));
        if ((held + lane * 3) % every) continue;
        let pick = -1;
        let low = -1;
        for (let t = 0; t < 40; t++) {
          const i = (Math.random() * n) | 0;
          if (leaving[i] > 0 || age[i] < GROW) continue;
          if (y[i] > low) { low = y[i]; pick = i; }
        }
        if (pick >= 0) {
          leaving[pick] = LEAVE;
          laneOf[pick] = ((lane - (LINES - 1) / 2) / ((LINES - 1) / 2)) * FAN;
        }
      }
    };

    let pace = 0;
    const reach = () => Math.min(W, H) * (0.01 + 0.13 * Math.min(1, pace / 70)) + gap * 0.4;

    const step = () => {
      const vmax = 4000 * STEP;
      if (pouring && poured < n) pourSome();
      const m0 = poured;
      for (let i = 0; i < m0; i++) age[i]++;
      if (holding && poured === n) holdPour();
      for (let i = 0; i < m0; i++)
        if (leaving[i] > 0 && --leaving[i] <= 0) {
          leaving[i] = 0;
          const a = laneOf[i] + (Math.random() - 0.5) * 0.04;
          x[i] = xp[i] = pointer.x;
          y[i] = yp[i] = pointer.y;
          vx[i] = Math.sin(a) * SPOUT_V * STEP;
          vy[i] = Math.cos(a) * SPOUT_V * STEP;
          age[i] = 0;
        }
      for (let i = 0; i < m0; i++) {
        const slow = Math.abs(vx[i]) + Math.abs(vy[i]);
        const keep = slow < 0.6 && crowd[i] > rest * 0.85 ? 0.8 : 0.999;
        vx[i] *= keep;
        vy[i] = vy[i] * keep + G;
        const v = Math.hypot(vx[i], vy[i]);
        if (v > vmax) { vx[i] *= vmax / v; vy[i] *= vmax / v; }
        xp[i] = x[i];
        yp[i] = y[i];
        x[i] += vx[i];
        y[i] += vy[i];
      }
      count.fill(0);
      for (let i = 0; i < m0; i++) {
        const c = Math.min(cols - 1, Math.max(0, (x[i] / h) | 0)) + Math.min(rows - 1, Math.max(0, (y[i] / h) | 0)) * cols;
        home[i] = c;
        count[c]++;
      }
      start[0] = 0;
      for (let c = 0; c < cols * rows; c++) start[c + 1] = start[c] + count[c];
      count.fill(0);
      for (let i = 0; i < m0; i++) sorted[start[home[i]] + count[home[i]]++] = i;
      const h2 = h * h;
      const touch = gap * 0.8;
      const scale = 0.5 * h * (13 / gap);
      const cap = gap * 0.2;
      for (let i = 0; i < m0; i++) {
        const cx = home[i] % cols;
        const cy = (home[i] / cols) | 0;
        let rho = 0, rhoN = 0, m = 0;
        for (let yy = cy - 1; yy <= cy + 1; yy++) {
          if (yy < 0 || yy >= rows) continue;
          for (let xx = cx - 1; xx <= cx + 1; xx++) {
            if (xx < 0 || xx >= cols) continue;
            const c = xx + yy * cols;
            for (let a = start[c]; a < start[c + 1]; a++) {
              const j = sorted[a];
              if (j === i) continue;
              const dx = x[j] - x[i];
              const dy = y[j] - y[i];
              const q2 = (dx * dx + dy * dy) / h2;
              if (q2 >= 1 || q2 < 1e-9) continue;
              const q = Math.sqrt(q2);
              const w = 1 - q;
              rho += w * w;
              rhoN += w * w * w;
              if (m < 256) {
                const d = q * h;
                nb[m] = j; nw[m] = w; nx[m] = dx / d; ny[m] = dy / d; nd[m] = d;
                m++;
              }
            }
          }
        }
        crowd[i] = rho;
        const P = (rho > rest ? K : K * PULL) * (rho - rest);
        const PN = KN * rhoN;
        let sx = 0, sy = 0;
        for (let k = 0; k < m; k++) {
          const w = nw[k];
          let D = (P * w + PN * w * w) * scale;
          if (nd[k] < touch) D += (touch - nd[k]) * 0.25;
          const j = nb[k];
          const soft = Math.min(age[i], age[j]) / FRESH;
          if (soft < 1) {
            D *= soft * soft;
            if (D < 0) D = 0;
          }
          if (D > cap) D = cap;
          else if (D < -cap) D = -cap;
          const jy = ny[k] * D;
          x[j] += nx[k] * D;
          y[j] += age[j] < FRESH && jy < 0 ? 0 : jy;
          sx -= nx[k] * D;
          sy -= ny[k] * D;
        }
        if (age[i] < FRESH && sy < 0) sy = 0;
        const st = Math.hypot(sx, sy);
        if (st > gap * 0.5) { sx *= (gap * 0.5) / st; sy *= (gap * 0.5) / st; }
        x[i] += sx;
        y[i] += sy;
      }
      const pr = reach();
      const sxp = pointer.x - pointer.lx;
      const syp = pointer.y - pointer.ly;
      const sl = sxp * sxp + syp * syp;
      for (let i = 0; i < m0; i++) {
        if (pointer.on && !holding && age[i] > FRESH) {
          const t = sl > 0 ? Math.min(1, Math.max(0, ((x[i] - pointer.lx) * sxp + (y[i] - pointer.ly) * syp) / sl)) : 1;
          const px = pointer.lx + sxp * t;
          const py = pointer.ly + syp * t;
          const dx = x[i] - px;
          const dy = y[i] - py;
          const d = Math.hypot(dx, dy) || 1e-3;
          if (d < pr) { x[i] = px + (dx / d) * pr; y[i] = py + (dy / d) * pr; }
        }
        if (x[i] < lo) x[i] = lo;
        else if (x[i] > W - lo) x[i] = W - lo;
        if (y[i] < lo) y[i] = lo;
        else if (y[i] > H - lo) y[i] = H - lo;
        vx[i] = x[i] - xp[i];
        vy[i] = y[i] - yp[i];
        const sp = Math.hypot(vx[i], vy[i]);
        if (sp > vmax) { vx[i] *= vmax / sp; vy[i] *= vmax / sp; }
        spin[i] += (vx[i] * 0.02 - spin[i]) * 0.1;
        ang[i] += spin[i];
      }
      for (let i = 0; i < m0; i++) {
        const cx = home[i] % cols;
        const cy = (home[i] / cols) | 0;
        let ax = 0, ay = 0, wt = 0;
        for (let yy = cy - 1; yy <= cy + 1; yy++) {
          if (yy < 0 || yy >= rows) continue;
          for (let xx = cx - 1; xx <= cx + 1; xx++) {
            if (xx < 0 || xx >= cols) continue;
            const c = xx + yy * cols;
            for (let a = start[c]; a < start[c + 1]; a++) {
              const j = sorted[a];
              if (j === i) continue;
              const q = Math.hypot(x[j] - x[i], y[j] - y[i]) / h;
              if (q >= 1) continue;
              const w = 1 - q;
              ax += vx[j] * w;
              ay += vy[j] * w;
              wt += w;
            }
          }
        }
        if (wt > 0 && age[i] > FRESH) {
          bx[i] = vx[i] + (ax / wt - vx[i]) * VISC;
          by[i] = vy[i] + (ay / wt - vy[i]) * VISC;
        } else {
          bx[i] = vx[i];
          by[i] = vy[i];
        }
      }
      for (let i = 0; i < m0; i++) { vx[i] = bx[i]; vy[i] = by[i]; }
    };

    const show = () => {
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!ready || !poured) return;
      for (let i = 0; i < poured; i++) {
        const t = Math.min(1, age[i] / GROW);
        const grow = 0.5 + 0.5 * t * t * (3 - 2 * t);
        const speed = Math.hypot(vx[i], vy[i]) / STEP;
        const swell = 1 + Math.min(0.75, speed / 2000);
        draw[i * 5] = x[i] * dpr;
        draw[i * 5 + 1] = y[i] * dpr;
        draw[i * 5 + 2] = ang[i];
        draw[i * 5 + 3] = kind[i];
        draw[i * 5 + 4] = grow * swell * (leaving[i] > 0 ? leaving[i] / LEAVE : 1);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, itemBuf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, draw, 0, poured * 5);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, atlas);
      gl.uniform1i(u.uAtlas, 0);
      gl.uniform2f(u.uView, el.width, el.height);
      gl.uniform1f(u.uHalf, half * dpr);
      gl.uniform2f(u.uGrid, gridCols, gridRows);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, poured);
    };

    // The loop sleeps once the pool is still and the pointer has rested.
    let raf = 0, running = false, visible = false, then = 0, carry = 0, calm = 0, lastMove = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - then) / 1000);
      then = now;
      carry += dt;
      const total = Math.max(1, Math.min(4, Math.round(carry / STEP)));
      pace += (Math.hypot(pointer.x - pointer.lx, pointer.y - pointer.ly) - pace) * 0.35;
      const fromX = pointer.lx, fromY = pointer.ly, toX = pointer.x, toY = pointer.y;
      let steps = 0;
      while (carry >= STEP && steps < 4) {
        pointer.lx = fromX + ((toX - fromX) * steps) / total;
        pointer.ly = fromY + ((toY - fromY) * steps) / total;
        pointer.x = fromX + ((toX - fromX) * (steps + 1)) / total;
        pointer.y = fromY + ((toY - fromY) * (steps + 1)) / total;
        step();
        carry -= STEP;
        steps++;
      }
      if (steps === 4) carry = 0;
      pointer.x = pointer.lx = toX;
      pointer.y = pointer.ly = toY;
      show();
      let fast = 0;
      for (let i = 0; i < poured; i += 3) fast = Math.max(fast, Math.abs(vx[i]) + Math.abs(vy[i]));
      calm = fast < 0.3 && poured === n ? calm + dt : 0;
      if (!visible || (calm > 1 && now - lastMove > 1500 && !holding)) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (running || !visible || !ready) return;
      running = true;
      calm = 0;
      then = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onMove = (e) => {
      const b = host.getBoundingClientRect();
      const px = e.clientX - b.left;
      const py = e.clientY - b.top;
      if (!pointer.on) { pointer.lx = px; pointer.ly = py; }
      pointer.x = px;
      pointer.y = py;
      pointer.on = true;
      lastMove = performance.now();
      wake();
    };
    const onDown = (e) => {
      onMove(e);
      if (e.button !== 0 && e.pointerType === "mouse") return;
      if (ignore && e.target.closest(ignore)) return;
      holding = true;
      wake();
    };
    const onLeave = () => { pointer.on = false; holding = false; };
    const onUp = (e) => {
      holding = false;
      if (e.pointerType === "touch") onLeave();
    };
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerdown", onDown);
    host.addEventListener("pointerleave", onLeave);
    host.addEventListener("pointerup", onUp);
    host.addEventListener("pointercancel", onLeave);

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible && !pouring && !reduced && ready) {
          pouring = true;
          lastMove = performance.now();
        }
        if (visible && !reduced) wake();
        else if (visible) show();
      },
      { threshold: 0.35 }
    );
    io.observe(host);

    let timer = 0;
    let lastWidth = 0;
    const ro = new ResizeObserver(() => {
      // Ignore height-only changes (a phone's address bar showing or hiding).
      if (host.clientWidth === lastWidth) return;
      const firstTime = lastWidth === 0;
      lastWidth = host.clientWidth;
      if (firstTime) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        layout();
        if (pouring) poured = reduced ? n : 0;
        show();
        wake();
      }, 150);
    });
    ro.observe(host);

    layout();
    show();
    Promise.all(images.map((img) => img.decode().catch(() => undefined))).then(() => {
      paintAtlas();
      show();
      if (visible && !reduced) {
        pouring = true;
        lastMove = performance.now();
        wake();
      }
    });
    return { stickerNames };
  }

  window.StickerFlood = { mount, sticker, stickerNames };
})();
