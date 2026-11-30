// Craig Baxter's CV site: theme toggle, hero intro, the hatched surname shadow, brand icons,
// scroll reveals and the scroll-driven timeline.
const root = document.documentElement;
const motionOK = matchMedia('(prefers-reduced-motion: no-preference)').matches;
root.classList.add('js'); // also set in <head> before first paint
window.siteReady = true;

const darkQuery = matchMedia('(prefers-color-scheme: dark)');
const isDark = () => root.dataset.theme === 'dark' || (!root.dataset.theme && darkQuery.matches);
const cssVar = (name) => getComputedStyle(root).getPropertyValue(name).trim();

/* ---- Theme toggle: follows the system until the visitor picks one, then remembers it. ---- */
const toggle = document.querySelector('.theme-toggle');
const labelToggle = () => toggle.setAttribute('aria-label', `Switch to ${isDark() ? 'light' : 'dark'} theme`);
const onThemeChange = () => { labelToggle(); drawHatch(); colourIcons(); readShapeColours(); hatchPatterns = null; if (!motionOK) stepShapes(0); };
toggle.addEventListener('click', () => {
  root.dataset.theme = isDark() ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
  onThemeChange();
});
darkQuery.addEventListener('change', onThemeChange);
labelToggle();

/* ---- Email, assembled here so the address isn't in the page source for scrapers. ---- */
for (const a of document.querySelectorAll('[data-email]')) {
  const [user, domain] = a.dataset.email.split('|');
  const address = `${user}@${domain}`;
  a.href = `mailto:${address}`;
  a.textContent = address;
}

/* ---- Brand icons before chips and links, as on the CV. ---- */
const SVG_NS = 'http://www.w3.org/2000/svg';
const toRgb = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
const luminance = (rgb) => {
  const [r, g, b] = rgb.map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// A brand colour too close to the background (Express on black, Lua on dark) is lightened
// or darkened towards the text colour until it reads at 3:1, the bar for graphics.
function readableFill(hex) {
  const bg = toRgb(cssVar('--bg').replace('#', '')); // the --bg tokens are all #rrggbb
  let c = toRgb(hex);
  const target = isDark() ? 255 : 0;
  for (let i = 0; i < 20 && contrast(c, bg) < 3; i++) c = c.map((v) => v + (target - v) * 0.15);
  return `rgb(${c.map(Math.round).join(' ')})`;
}
function addIcons() {
  if (!window.ICONS) return;
  for (const el of document.querySelectorAll('[data-icon]')) {
    const icon = window.ICONS[el.dataset.icon];
    if (!icon) continue;
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', icon.stroke ? 'icon icon--outline' : 'icon');
    if (icon.stroke) svg.innerHTML = icon.stroke;
    else {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', icon.d);
      path.dataset.hex = icon.hex;
      svg.append(path);
    }
    el.prepend(svg);
  }
  colourIcons();
}
function colourIcons() {
  for (const path of document.querySelectorAll('path[data-hex]')) path.setAttribute('fill', readableFill(path.dataset.hex));
}
addIcons();

/* ---- Hero: split "Craig" into letters so they can rise one after another. Screen readers
   still get the whole word from the aria-label. ---- */
for (const el of document.querySelectorAll('[data-split]')) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.textContent = '';
  [...text].forEach((ch, i) => {
    const span = document.createElement('span');
    span.className = 'char';
    span.setAttribute('aria-hidden', 'true');
    span.style.setProperty('--i', i);
    span.textContent = ch;
    el.append(span);
  });
}

/* ---- The hatched shadow behind "Baxter", drawn on a canvas as on the CV: diagonal accent
   lines filling the word, set down and right of it. Redrawn on resize and theme change. ---- */
const SCALE = Math.min(4, Math.ceil(devicePixelRatio * 2));
const surname = document.querySelector('[data-hatch]');
const canvas = document.createElement('canvas');
canvas.className = 'hatch';
canvas.setAttribute('aria-hidden', 'true');
surname.append(canvas);

function drawHatch() {
  const style = getComputedStyle(surname);
  const size = parseFloat(style.fontSize);
  const font = `italic 400 ${size}px Fraunces`;
  const ctx = canvas.getContext('2d');
  ctx.font = font;
  ctx.letterSpacing = style.letterSpacing;
  const text = surname.firstChild.textContent;
  const m = ctx.measureText(text);
  const ascent = m.fontBoundingBoxAscent, descent = m.fontBoundingBoxDescent, pad = size * 0.25;
  const width = m.width + pad * 2, height = ascent + descent + pad * 2;
  canvas.width = Math.ceil(width * SCALE);
  canvas.height = Math.ceil(height * SCALE);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const c = canvas.getContext('2d');
  c.scale(SCALE, SCALE);
  c.font = font;
  c.letterSpacing = style.letterSpacing;
  const p = Math.max(2, Math.round(size * 0.065 * SCALE));
  const tile = document.createElement('canvas');
  tile.width = tile.height = p;
  const t = tile.getContext('2d');
  t.strokeStyle = cssVar('--accent');
  t.lineWidth = SCALE;
  t.beginPath();
  for (const k of [-p, 0, p]) { t.moveTo(k, 0); t.lineTo(k + p, p); }
  t.stroke();
  const pattern = c.createPattern(tile, 'repeat');
  pattern.setTransform(new DOMMatrix().scale(1 / SCALE));
  c.fillStyle = pattern;
  c.fillText(text, pad, pad + ascent);

  // Line the canvas's text up with the real word, then nudge it down and right.
  const offset = size * 0.045;
  const lineTop = (parseFloat(style.lineHeight) - (ascent + descent)) / 2;
  canvas.style.left = `${offset - pad}px`;
  canvas.style.top = `${lineTop + offset - pad}px`;
  canvas.style.setProperty('--offset', `${offset}px`);
}

// The rest (scroll reveals, section numbers, the logo cycle and background shapes) waits until
// the name is in and starts with the tagline (its animation-delay in site.css is 1.1s), so
// nothing competes with the name coming in. Scrolling during the intro starts it straight away.
const INTRO_MS = 1100;
let introDone = false;
const finishIntro = () => {
  if (introDone) return;
  introDone = true;
  startReveals();
  // Next frame, so the reveals get their first frame before any logo work happens.
  requestAnimationFrame(() => requestAnimationFrame(startLogoStage));
  document.querySelector('.ambient').classList.add('on');
};
addEventListener('scroll', finishIntro, { once: true, passive: true });

document.fonts.load('italic 400 100px Fraunces', 'Baxter').then(() => {
  drawHatch();
  if (!motionOK) return finishIntro();
  // Start the intro only once the fonts are in, so letters don't change shape mid-animation.
  requestAnimationFrame(() => root.classList.add('intro'));
  setTimeout(finishIntro, INTRO_MS);
});

/* ---- Hero logo stage: cycles through tech logos from the CV's icon set. Each one draws its
   outline, two accent dashes chase round it, and the CV's hatching fills it. ---- */
const STAGE_LOGOS = ['react', 'typescript', 'nodedotjs', 'graphql', 'vite', 'storybook'];
const LOGO_MS = 6500;
const stage = document.querySelector('.logo-stage');
let logoIndex = 0, logoTimer = 0, stageVisible = true;

// An icon is usually several separate outlines in one path (React's orbits and nucleus), and a
// dash pattern restarts on each one, so small pieces would end up fully lit. Split the path into
// its pieces (subpaths); each then draws on by itself, and the chasing dashes run round the
// longest one. A subpath that starts with a relative "m" is relative to where the previous one
// ended, so this tracks the pen through every command to give each piece an absolute start.
const ARG_COUNTS = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };
function splitSubpaths(d) {
  // Tokenise. Arc flags can be written run together ("a1 1 0 01 2 2"), so they're read one digit at a time.
  const tokens = [];
  const re = /([MmLlHhVvCcSsQqTtAaZz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
  let cmd = null, argIndex = 0, m;
  while ((m = re.exec(d))) {
    if (m[1]) { cmd = m[1]; argIndex = 0; tokens.push(m[1]); continue; }
    const isFlag = cmd && cmd.toLowerCase() === 'a' && (argIndex % 7 === 3 || argIndex % 7 === 4);
    if (isFlag && m[2].length > 1 && /^[01]+/.test(m[2])) {
      // Split "01" or "0.5"-style run-togethers: the first character is the flag.
      tokens.push(m[2][0]);
      re.lastIndex -= m[2].length - 1;
    } else tokens.push(m[2]);
    argIndex++;
  }
  // Walk the commands, tracking the pen, and cut a new piece at every moveto.
  const pieces = [];
  let x = 0, y = 0, startX = 0, startY = 0, current = '', i = 0;
  while (i < tokens.length) {
    const c = tokens[i++];
    const lower = c.toLowerCase(), rel = c === lower, n = ARG_COUNTS[lower];
    if (lower === 'z') { current += 'Z'; x = startX; y = startY; continue; }
    let first = true;
    do {
      const args = tokens.slice(i, i + n).map(Number);
      i += n;
      if (lower === 'm' && first) {
        if (current) pieces.push(current);
        x = rel ? x + args[0] : args[0];
        y = rel ? y + args[1] : args[1];
        startX = x; startY = y;
        current = `M${+x.toFixed(4)} ${+y.toFixed(4)}`;
      } else {
        // Extra pairs after a moveto are linetos.
        const out = lower === 'm' ? (rel ? 'l' : 'L') : c;
        current += out + args.join(' ');
        if (lower === 'h') x = rel ? x + args[0] : args[0];
        else if (lower === 'v') y = rel ? y + args[0] : args[0];
        else { x = rel ? x + args[n - 2] : args[n - 2]; y = rel ? y + args[n - 1] : args[n - 1]; }
      }
      first = false;
    } while (i < tokens.length && !/[A-Za-z]/.test(tokens[i]));
  }
  if (current) pieces.push(current);
  return pieces;
}

const pieceCache = new Map();
const lengthProbe = document.createElementNS(SVG_NS, 'path');
function logoPieces(name, d) {
  if (pieceCache.has(name)) return pieceCache.get(name);
  const result = splitSubpaths(d).map((pd) => {
    lengthProbe.setAttribute('d', pd);
    return { d: pd, length: lengthProbe.getTotalLength() };
  });
  pieceCache.set(name, result);
  return result;
}

function buildLogo(name, id) {
  const d = window.ICONS?.[name]?.d;
  if (!d) return null;
  const pieces = logoPieces(name, d);
  const longest = pieces.reduce((a, b) => (b.length > a.length ? b : a), pieces[0]);
  const w = 0.6; // hatch spacing, in the icon's 24-unit grid
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'stage-logo');
  // pathLength="100" lets the CSS dash animations work in percentages of each outline.
  svg.innerHTML = `
    <defs><pattern id="${id}" class="logo-hatch" patternUnits="userSpaceOnUse" width="${w}" height="${w}">
      <line x1="${-w}" y1="0" x2="0" y2="${w}"/><line x1="0" y1="0" x2="${w}" y2="${w}"/><line x1="${w}" y1="0" x2="${2 * w}" y2="${w}"/>
    </pattern></defs>
    <path class="logo-fill" d="${d}" style="fill: url(#${id})"/>
    ${pieces.map((p) => `<path class="logo-outline" d="${p.d}" pathLength="100"/>`).join('')}
    <path class="logo-comet" d="${longest.d}" pathLength="100"/>
    <path class="logo-comet" d="${longest.d}" pathLength="100"/>`;
  return svg;
}
function showNextLogo() {
  const old = stage.querySelector('.stage-logo:not(.leaving)');
  if (old) { old.classList.add('leaving'); setTimeout(() => old.remove(), 1000); }
  const svg = buildLogo(STAGE_LOGOS[logoIndex % STAGE_LOGOS.length], `logo-hatch-${logoIndex}`);
  logoIndex++;
  if (!svg) return;
  stage.append(svg);
  if (motionOK) requestAnimationFrame(() => svg.classList.add('drawing'));
}
function scheduleLogos() {
  clearInterval(logoTimer);
  if (motionOK && stageVisible && !document.hidden) logoTimer = setInterval(showNextLogo, LOGO_MS);
}
function startLogoStage() {
  if (!stage || getComputedStyle(stage).display === 'none') return;
  showNextLogo();
  scheduleLogos();
  // Pause while the hero is off screen or the tab is hidden, so it costs nothing in the background.
  new IntersectionObserver(([e]) => {
    stageVisible = e.isIntersecting;
    stage.classList.toggle('paused', !stageVisible);
    scheduleLogos();
  }).observe(stage);
  document.addEventListener('visibilitychange', scheduleLogos);
}

/* ---- Background shapes: small outline marks from the CV (the timeline's square marker, plus
   signs, circles, triangles, hatched squares) drifting across the whole window on a canvas.
   Each has its own speed and heading, spins, and flips on a second axis so it seems to tumble
   in 3D. They wrap round the edges, ease away from the cursor, and scrolling nudges them, so
   they feel part of the page. Stops when the tab is hidden; still with reduced motion. ---- */
const ambient = document.querySelector('.ambient');
const shapeCanvas = document.createElement('canvas');
ambient.append(shapeCanvas);
const sctx = shapeCanvas.getContext('2d');
let shapes = [], shapeColours = {}, viewW = 0, viewH = 0, dpr = 1;
const pointer = { x: -1e4, y: -1e4 };

function readShapeColours() { shapeColours = { accent: cssVar('--accent'), gold: cssVar('--accent-secondary') }; }
function sizeShapeCanvas() {
  dpr = Math.min(2, devicePixelRatio || 1);
  viewW = innerWidth; viewH = innerHeight;
  shapeCanvas.width = viewW * dpr; shapeCanvas.height = viewH * dpr;
  shapeCanvas.style.width = `${viewW}px`; shapeCanvas.style.height = `${viewH}px`;
}
function makeShapes() {
  const kinds = ['marker', 'plus', 'circle', 'triangle', 'hatched', 'triangle', 'plus', 'circle'];
  const count = viewW < 700 ? 12 : 22;
  shapes = Array.from({ length: count }, (_, i) => {
    const speed = 12 + Math.random() * 22; // px per second
    const heading = Math.random() * Math.PI * 2;
    return {
      kind: kinds[i % kinds.length],
      x: Math.random() * viewW, y: Math.random() * viewH,
      vx: Math.cos(heading) * speed, vy: Math.sin(heading) * speed,
      size: 10 + Math.random() * 6,
      angle: Math.random() * Math.PI * 2, spin: (Math.random() - 0.5) * 0.9,      // radians per second
      flip: Math.random() * Math.PI * 2, flipSpeed: 0.4 + Math.random() * 0.9,    // the 3D tumble
      colour: Math.random() < 0.6 ? 'accent' : 'gold',
      pushX: 0, pushY: 0, excite: 0,
    };
  });
}
function drawShape(s) {
  const excite = s.excite || 0;
  const h = (s.size / 2) * (1 + excite * 0.6);
  sctx.save();
  sctx.globalAlpha = Math.min(1, sctx.globalAlpha * (1 + excite * 0.8));
  sctx.translate(s.x, s.y);
  sctx.rotate(s.angle);
  // Squash one axis with the flip phase: reads as the shape turning over in 3D.
  sctx.scale(Math.max(0.08, Math.abs(Math.cos(s.flip))), 1);
  sctx.strokeStyle = sctx.fillStyle = shapeColours[s.colour];
  sctx.lineWidth = 1.3 / Math.max(0.35, Math.abs(Math.cos(s.flip)));
  sctx.beginPath();
  switch (s.kind) {
    case 'marker': // the CV timeline's square marker: a faint frame round a solid square
      sctx.globalAlpha *= 0.5; sctx.strokeRect(-h, -h, s.size, s.size); sctx.globalAlpha /= 0.5;
      sctx.fillRect(-h * 0.4, -h * 0.4, h * 0.8, h * 0.8);
      break;
    case 'plus': sctx.moveTo(0, -h); sctx.lineTo(0, h); sctx.moveTo(-h, 0); sctx.lineTo(h, 0); sctx.stroke(); break;
    case 'circle': sctx.arc(0, 0, h * 0.8, 0, Math.PI * 2); sctx.stroke(); break;
    case 'triangle': sctx.moveTo(0, -h); sctx.lineTo(h * 0.9, h * 0.7); sctx.lineTo(-h * 0.9, h * 0.7); sctx.closePath(); sctx.stroke(); break;
    case 'hatched': // a small square of the CV's hatching
      sctx.strokeRect(-h, -h, s.size, s.size);
      sctx.beginPath();
      for (let k = -h; k < h; k += s.size / 3.2) { sctx.moveTo(k, -h); sctx.lineTo(Math.min(h, k + (h - -h)), Math.min(h, -h + (h - k))); }
      sctx.lineWidth *= 0.7; sctx.stroke();
      break;
  }
  sctx.restore();
}
/* Cursor trail: moving the pointer reveals the CV's diagonal hatching along its path. Fresh
   trail is bold indigo hatching; as it ages it cross-fades to fine gold hatching, which thins
   out and vanishes. Each frame, two masks (fresh and ageing) are rebuilt from the recent
   pointer positions (rebuilding rather than fading the old masks means it always clears
   completely), and each hatching is drawn through its mask under the shapes. */
const TRAIL_SCALE = 0.5;        // the masks are soft, so half resolution is plenty
const TRAIL_RADIUS = 95;        // px
const TRAIL_LIFE = 1400;        // ms for a point to fade out completely
const TRAIL_SPACING = 14;       // px between points along a fast move
const makeLayer = () => { const c = document.createElement('canvas'); return { c, x: c.getContext('2d') }; };
const freshMask = makeLayer(), ageMask = makeLayer(), freshLayer = makeLayer(), ageLayer = makeLayer();
let trailLast = null, trailPoints = [], hatchPatterns = null;

function sizeTrail() {
  for (const m of [freshMask, ageMask]) { m.c.width = Math.ceil(viewW * TRAIL_SCALE); m.c.height = Math.ceil(viewH * TRAIL_SCALE); }
  for (const l of [freshLayer, ageLayer]) { l.c.width = viewW * dpr; l.c.height = viewH * dpr; }
  hatchPatterns = null;
}
function hatchTile(colour, width) {
  const p = Math.round(9 * dpr); // line spacing, the same for both so they line up
  const tile = document.createElement('canvas');
  tile.width = tile.height = p;
  const t = tile.getContext('2d');
  t.strokeStyle = colour;
  t.lineWidth = width * dpr;
  t.beginPath();
  for (const k of [-p, 0, p]) { t.moveTo(k, 0); t.lineTo(k + p, p); }
  t.stroke();
  return tile;
}
function trailHatches() {
  return (hatchPatterns ??= {
    fresh: freshLayer.x.createPattern(hatchTile(shapeColours.accent, 1.3), 'repeat'),
    age: ageLayer.x.createPattern(hatchTile(shapeColours.gold, 0.7), 'repeat'),
  });
}
function addTrailPoint(x, y) {
  if (!motionOK) return;
  const now = performance.now();
  // Fill in points along the segment since the last one, so fast moves leave a continuous
  // trail. Each point keeps the direction and speed of the move, to sweep shapes along with it.
  if (trailLast) {
    const dx = x - trailLast.x, dy = y - trailLast.y, dist = Math.hypot(dx, dy);
    const steps = Math.min(40, Math.ceil(dist / TRAIL_SPACING));
    const elapsed = Math.max(8, now - trailLast.t);
    const speed = Math.min(1.5, dist / elapsed); // px per ms, capped
    const ux = dist ? dx / dist : 0, uy = dist ? dy / dist : 0;
    for (let i = 1; i <= steps; i++) {
      trailPoints.push({ x: trailLast.x + (dx * i) / steps, y: trailLast.y + (dy * i) / steps, t: now, ux, uy, speed });
    }
  } else trailPoints.push({ x, y, t: now, ux: 0, uy: 0, speed: 0 });
  if (trailPoints.length > 500) trailPoints.splice(0, trailPoints.length - 500);
  trailLast = { x, y, t: now };
}
// How strongly a point shows in each mask over its life (age 0 → 1): fresh indigo fades out
// over the first half; gold rises behind it, peaks, then thins away.
const freshWeight = (age) => Math.max(0, 1 - age / 0.5) ** 1.5;
const ageWeight = (age) => Math.sin(Math.PI * Math.min(1, age * 1.15)) * (1 - age) * 1.6;
function stamp(ctx, p, alpha) {
  if (alpha <= 0.004) return;
  const r = TRAIL_RADIUS * TRAIL_SCALE, sx = p.x * TRAIL_SCALE, sy = p.y * TRAIL_SCALE;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  g.addColorStop(0, `rgba(0,0,0,${alpha})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
}
function drawHatchThrough(layer, mask, pattern, alpha) {
  layer.x.globalCompositeOperation = 'source-over';
  layer.x.clearRect(0, 0, layer.c.width, layer.c.height);
  layer.x.fillStyle = pattern;
  layer.x.fillRect(0, 0, layer.c.width, layer.c.height);
  layer.x.globalCompositeOperation = 'destination-in';
  layer.x.drawImage(mask.c, 0, 0, layer.c.width, layer.c.height);
  sctx.globalAlpha = alpha;
  sctx.drawImage(layer.c, 0, 0);
}
function drawTrail() {
  const now = performance.now();
  while (trailPoints.length && now - trailPoints[0].t > TRAIL_LIFE) trailPoints.shift();
  if (!trailPoints.length) return;
  freshMask.x.clearRect(0, 0, freshMask.c.width, freshMask.c.height);
  ageMask.x.clearRect(0, 0, ageMask.c.width, ageMask.c.height);
  for (const p of trailPoints) {
    const age = (now - p.t) / TRAIL_LIFE;
    stamp(freshMask.x, p, 0.38 * freshWeight(age));
    stamp(ageMask.x, p, 0.3 * ageWeight(age));
  }
  const patterns = trailHatches();
  sctx.save();
  sctx.setTransform(1, 0, 0, 1, 0, 0);
  const dark = isDark();
  drawHatchThrough(ageLayer, ageMask, patterns.age, dark ? 0.85 : 0.75);
  drawHatchThrough(freshLayer, freshMask, patterns.fresh, dark ? 0.9 : 0.65);
  sctx.restore();
}
// How much the trail is acting on a point in the window: 0 when no fresh trail is near.
// Returns the strength and the direction the trail there was moving.
function trailForce(x, y) {
  const now = performance.now();
  let fx = 0, fy = 0, strength = 0;
  for (let i = trailPoints.length - 1; i >= 0; i--) {
    const p = trailPoints[i];
    const age = (now - p.t) / TRAIL_LIFE;
    if (age > 0.6) break; // only the fresher part of the trail pushes
    const d = Math.hypot(x - p.x, y - p.y);
    if (d > TRAIL_RADIUS) continue;
    const w = (1 - d / TRAIL_RADIUS) * (1 - age / 0.6);
    fx += p.ux * p.speed * w; fy += p.uy * p.speed * w;
    strength = Math.max(strength, w);
  }
  return { fx, fy, strength };
}

let lastTime = 0, shapeFrame = 0, scrollNudge = 0, lastScrollY = scrollY;
function stepShapes(now) {
  const dt = Math.min(0.05, (now - (lastTime || now)) / 1000);
  lastTime = now;
  sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sctx.clearRect(0, 0, viewW, viewH);
  if (motionOK) drawTrail();
  sctx.globalAlpha = isDark() ? 0.75 : 0.6;
  scrollNudge *= 0.9; // scrolling pushes the shapes up a little, then it settles
  const pad = 24;
  for (const s of shapes) {
    // Ease away from the cursor when it comes within 120px.
    const dx = s.x - pointer.x, dy = s.y - pointer.y, dist = Math.hypot(dx, dy);
    if (dist < 120 && dist > 0.1) { const f = (1 - dist / 120) * 140; s.pushX += (dx / dist) * f * dt; s.pushY += (dy / dist) * f * dt; }
    // Swept along by the trail: pushed the way the mouse was moving, and briefly excited
    // (bigger, brighter, spinning faster) while the trail is over it.
    const trail = trailPoints.length ? trailForce(s.x, s.y) : null;
    if (trail && trail.strength > 0) {
      s.pushX += trail.fx * 900 * dt; s.pushY += trail.fy * 900 * dt;
      s.excite = Math.min(1, s.excite + trail.strength * 4 * dt);
    }
    s.excite = Math.max(0, (s.excite || 0) - dt * 0.8);
    s.pushX *= 0.95; s.pushY *= 0.95;
    s.x += (s.vx + s.pushX) * dt;
    s.y += (s.vy + s.pushY) * dt - scrollNudge * 0.25;
    s.angle += s.spin * (1 + s.excite * 5) * dt;
    s.flip += s.flipSpeed * (1 + s.excite * 3) * dt;
    if (s.x < -pad) s.x = viewW + pad; else if (s.x > viewW + pad) s.x = -pad;
    if (s.y < -pad) s.y = viewH + pad; else if (s.y > viewH + pad) s.y = -pad;
    drawShape(s);
  }
  if (motionOK && !document.hidden) shapeFrame = requestAnimationFrame(stepShapes);
}
function startShapes() {
  cancelAnimationFrame(shapeFrame);
  lastTime = 0;
  if (motionOK) shapeFrame = requestAnimationFrame(stepShapes);
  else stepShapes(0); // reduced motion: draw them once, standing still
}
readShapeColours();
sizeShapeCanvas();
sizeTrail();
makeShapes();
startShapes();
addEventListener('resize', () => { sizeShapeCanvas(); sizeTrail(); if (!motionOK) stepShapes(0); });
addEventListener('pointermove', (e) => {
  pointer.x = e.clientX; pointer.y = e.clientY;
  // Mouse and pen only: on touch screens a finger drag is a scroll, not a trail.
  if (e.pointerType !== 'touch') addTrailPoint(e.clientX, e.clientY);
}, { passive: true });
document.documentElement.addEventListener('pointerleave', () => { pointer.x = pointer.y = -1e4; trailLast = null; });
addEventListener('scroll', () => { scrollNudge += (scrollY - lastScrollY) * 0.3; lastScrollY = scrollY; }, { passive: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) startShapes(); });

/* ---- Sticky header goes frosted once the page scrolls under it. ---- */
const onScrollHeader = () => root.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---- Scroll reveals. Each [data-reveal] fades up when it enters the viewport; within a
   section they're staggered. Sections get .in too, for their big number. ---- */
for (const section of document.querySelectorAll('.section')) {
  section.querySelectorAll('[data-reveal]').forEach((el, i) => el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`));
}
document.querySelectorAll('.skill-group').forEach((group) => {
  group.querySelectorAll('.chips li').forEach((li, i) => li.style.setProperty('--c', i));
});
function startReveals() {
  const targets = document.querySelectorAll('[data-reveal], .section');
  if (!('IntersectionObserver' in window)) return targets.forEach((el) => el.classList.add('in'));
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  targets.forEach((el) => io.observe(el));
}

/* ---- Timeline: the rail fills as you scroll, tracking a line 60% down the viewport, and
   each marker pops on as the fill reaches it. ---- */
const jobs = [...document.querySelectorAll('[data-timeline] .job')];
function updateTimeline() {
  const mark = innerHeight * 0.6;
  for (const job of jobs) {
    const dot = job.querySelector('.job-dot').getBoundingClientRect();
    const line = job.querySelector('.job-line');
    job.classList.toggle('on', dot.top < mark);
    if (line) {
      const r = line.getBoundingClientRect();
      const fill = Math.min(1, Math.max(0, (mark - r.top) / r.height));
      line.style.setProperty('--fill', fill.toFixed(3));
    }
  }
}
if (motionOK) {
  let frame = 0;
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(updateTimeline); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  updateTimeline();
}

let resizeFrame = 0;
addEventListener('resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(drawHatch); });
