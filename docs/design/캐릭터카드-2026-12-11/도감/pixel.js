// 픽셀 엔진(도감 시안) — 32 × 32 격자에 재료를 칠하고, 규칙으로 외곽선과 명암을 넣고, 얼굴을 찍는다.
// 해상도는 32 로 확정(2026-12-11 사용자 "32 × 32 가 더 낫다"). 64 로 올리지 않는다.
// 명암 규칙: 빈칸이 칠한 칸과 닿으면 외곽선, 오른쪽이나 아래가 비거나 다른 재료면 그늘, 위가 비면 밝은 칸.
// 소품, 모자는 withOutline 으로 둘레 1칸을 먼저 깔아 몸과 갈린다.

const PX = (() => {
  const N = 32;
  const OUTLINE = '#161b26';
  const INK = '#161b26';

  /* 재료: [바탕, 그늘, 밝은 칸] */
  const MAT = {
    ol: [OUTLINE, OUTLINE, OUTLINE],
    // 종족
    skin: ['#f3c7a0', '#d39a73', '#ffe0c4'], elf: ['#f7dcc6', '#d9b08f', '#fff0e2'],
    gob: ['#7cc96a', '#4f9a49', '#a8e08f'], orc: ['#7fa88f', '#557a64', '#a7cbb3'],
    slime: ['#5ec8e8', '#2f8fb8', '#a6ecff'], bone: ['#ece6d6', '#b9ad94', '#fffaf0'],
    ghost: ['#eef3ff', '#b3bedb', '#ffffff'], bot: ['#b9c3cf', '#7f8c9c', '#e3e9ef'],
    fur: ['#f2a65a', '#c27a35', '#ffc98a'], dragon: ['#9b6be0', '#6a43a8', '#c3a0ff'],
    stem: ['#f4ead2', '#cfc1a0', '#fffaf0'], cap: ['#e0534a', '#a8322b', '#ff8a7a'],
    hairB: ['#6b4a33', '#4a3222', '#8c6647'], hairG: ['#f2d16b', '#c9a23c', '#fff0a8'],
    hairR: ['#c8612d', '#94431c', '#e88a52'], hairK: ['#2e3340', '#1e222c', '#454b5c'],
    horn: ['#f2e2b8', '#c9b27f', '#fff6dc'], wing: ['#c3a0ff', '#8f6ad6', '#e2d2ff'],
    screen: ['#20323f', '#20323f', '#20323f'],
    // 옷, 소품
    metal: ['#a9b4c2', '#6e7b8c', '#dde3ea'], blade: ['#e6ecf2', '#9aa6b4', '#ffffff'],
    gold: ['#f2c14e', '#c58f22', '#ffe39a'], leather: ['#9b6a43', '#6b4529', '#c18c5f'],
    wood: ['#a8743f', '#75502a', '#cf9a5f'], red: ['#e0534a', '#a8322b', '#ff8a7a'],
    orange: ['#f08a32', '#b8601a', '#ffb36b'], vest: ['#c9a46a', '#977645', '#e6c58f'],
    shirt: ['#eef1f5', '#c3cad4', '#ffffff'], navy: ['#3a4677', '#252d52', '#56649c'],
    robe: ['#4a78d6', '#2f54a3', '#7aa0ee'], purple: ['#7b4fc9', '#55348f', '#a27ce6'],
    book: ['#8a4b3a', '#5e3024', '#b06a55'], green: ['#3fae6a', '#2a7d4b', '#6fd394'],
    forest: ['#4f8a3c', '#355f28', '#74b05c'], pants: ['#4a5263', '#333946', '#6a7386'],
    boots: ['#6b4a33', '#4a3222', '#8c6647'], pink: ['#f07fb0', '#c2507f', '#ffadd0'],
    potion: ['#ff6fa8', '#c93d78', '#ffa8cb'], glass: ['#cfe9f5', '#8fb8cc', '#ffffff'],
    gem: ['#5ee0f0', '#2a9fb5', '#b5f6ff'], box: ['#c99a62', '#966c3c', '#e6bd88'],
    olive: ['#8a8f4a', '#63672f', '#adb26a'], tweed: ['#a58a64', '#7a6343', '#c7ab82'],
    tan: ['#d8b98a', '#a88a5c', '#f0d6ab'], headset: ['#3a4152', '#262b38', '#566079'],
    gray: ['#9aa3b2', '#6c7586', '#c3cad6'], hood: ['#2f3a5c', '#1f2740', '#47557f'],
    can: ['#9be15d', '#62a62c', '#c8f597'], khaki: ['#d8c08a', '#a8905b', '#f0dcae'],
    lamp: ['#ffd166', '#d9a330', '#fff0b3'], visor: ['#5b6cff', '#3b46c4', '#97a3ff'],
    beret: ['#c0392b', '#8c251b', '#e0675a'], apron: ['#e9dcc0', '#bfae8a', '#fff6e2'],
    redcoat: ['#b8433a', '#842c25', '#d9685f'], white: ['#f6f8fb', '#cdd4de', '#ffffff'],
  };

  const grid = () => Array.from({ length: N }, () => Array(N).fill(null));
  const inb = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

  function rect(g, x0, y0, x1, y1, m) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y)) g[y][x] = m; }
  function ell(g, cx, cy, rx, ry, m, keep = () => true) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
      if (dx * dx + dy * dy <= 1 && keep(x, y)) g[y][x] = m;
    }
  }
  function poly(g, pts, m) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const px = x + .5, py = y + .5; let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) g[y][x] = m;
    }
  }
  /* 문자 그림: '#' 칸을 재료로 칠한다(하트처럼 작은 모양용) */
  function stamp(g, x0, y0, rows, m) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#' && inb(x0 + i, y0 + j)) g[y0 + j][x0 + i] = m; })); }
  /* 이미 칠한 칸 중 특정 재료 위에만 칠한다(머리띠, 고글처럼 머리 모양을 따라가야 할 때) */
  function onMats(g, mats, x0, x1, y0, y1, m) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inb(x, y) && mats.includes(g[y][x])) g[y][x] = m; }

  function withOutline(g, draw) {
    const t = grid(); draw(t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (t[y][x])
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (inb(nx, ny) && !t[ny][nx]) g[ny][nx] = 'ol';
      }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (t[y][x]) g[y][x] = t[y][x];
  }

  function shade(g) {
    const at = (x, y) => (inb(x, y) ? g[y][x] : null);
    const out = Array.from({ length: N }, () => Array(N).fill(null));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const m = g[y][x];
      if (!m) {
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy))) out[y][x] = OUTLINE;
        continue;
      }
      const [base, dark, light] = MAT[m];
      const dn = at(x, y + 1), rt = at(x + 1, y), up = at(x, y - 1), lf = at(x - 1, y);
      if (!dn || !rt || (dn !== m && dn !== 'ol')) out[y][x] = dark;
      else if (!up || up === 'ol' || (!lf && up !== m)) out[y][x] = light;
      else out[y][x] = base;
    }
    return out;
  }
  const dot = (o, pts, c) => pts.forEach(([x, y]) => { if (inb(x, y)) o[y][x] = c; });

  /* ---------- 표정 ----------
     E: { lx, rx, y, mouth, cheek } — 두 눈의 왼쪽 칸 x, 눈 맨 위 y, 입 y, 볼 y */
  const MOODS = ['smile', 'grin', 'brave', 'open', 'wink', 'sleepy', 'smug', 'star', 'teary'];
  const BLUSH = '#f7a1a1', WHITE = '#ffffff', TEAR = '#6cc4ff', MOUTH_IN = '#e0534a';

  const eyeOpen = (o, x, y, ink = INK) => { dot(o, [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1], [x, y + 2], [x + 1, y + 2]], ink); dot(o, [[x, y]], WHITE); };
  const eyeClosed = (o, x, y, ink = INK) => dot(o, [[x - 1, y + 2], [x, y + 1], [x + 1, y + 1], [x + 2, y + 2]], ink);
  const eyeLine = (o, x, y, ink = INK) => dot(o, [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1]], ink);
  const eyeHalf = (o, x, y, ink = INK) => dot(o, [[x - 1, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x, y + 2], [x + 1, y + 2]], ink);
  const eyeStar = (o, x, y, ink = INK) => { eyeOpen(o, x, y, ink); dot(o, [[x + 1, y + 2]], WHITE); };

  function eyes(o, E, mood, ink = INK) {
    const { lx, rx, y } = E;
    const pair = (fl, fr = fl) => { fl(o, lx, y, ink); fr(o, rx, y, ink); };
    if (mood === 'grin') pair(eyeClosed);
    else if (mood === 'wink') pair(eyeClosed, eyeOpen);
    else if (mood === 'sleepy') { pair(eyeLine); dot(o, [[lx, y + 2], [lx + 1, y + 2], [rx, y + 2], [rx + 1, y + 2]], '#7a8aa6'); }
    else if (mood === 'smug') pair(eyeHalf);
    else if (mood === 'star') pair(eyeStar);
    else pair(eyeOpen);
    if (mood === 'brave') dot(o, [[lx - 1, y - 2], [lx, y - 2], [lx + 1, y - 1], [rx + 2, y - 2], [rx + 1, y - 2], [rx, y - 1]], ink);
    if (mood === 'teary') dot(o, [[lx, y + 3], [lx, y + 4], [rx + 1, y + 3]], TEAR);
    if (mood === 'star') dot(o, [[rx + 4, y - 3], [rx + 3, y - 2], [rx + 5, y - 2], [rx + 4, y - 1]], '#ffe39a');
  }
  function mouth(o, m, mood, ink = INK, cx = 16) {
    const L = cx - 2;
    if (mood === 'open') { dot(o, [[L + 1, m], [L + 2, m], [L + 1, m + 1], [L + 2, m + 1]], ink); dot(o, [[L + 1, m + 1], [L + 2, m + 1]], MOUTH_IN); }
    else if (mood === 'grin' || mood === 'star') { dot(o, [[L, m], [L + 3, m], [L + 1, m + 1], [L + 2, m + 1]], ink); dot(o, [[L + 1, m], [L + 2, m]], WHITE); }
    else if (mood === 'brave') dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
    else if (mood === 'smug') dot(o, [[L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
    else if (mood === 'teary') dot(o, [[L, m + 1], [L + 1, m], [L + 2, m + 1], [L + 3, m]], ink);
    else if (mood === 'sleepy') dot(o, [[L + 1, m], [L + 2, m], [L + 1, m + 1], [L + 2, m + 1]], ink);
    else if (mood === 'wink') { dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink); dot(o, [[L + 2, m + 2]], MOUTH_IN); }
    else dot(o, [[L, m], [L + 1, m + 1], [L + 2, m + 1], [L + 3, m]], ink);
  }
  function cheeks(o, E, c = BLUSH) { dot(o, [[E.lx - 2, E.cheek], [E.lx - 1, E.cheek], [E.rx + 2, E.cheek], [E.rx + 3, E.cheek]], c); }
  function face(o, E, mood) { eyes(o, E, mood); mouth(o, E.mouth, mood); cheeks(o, E); }

  function toSvg(o, view = `0 0 ${N} ${N}`, label = '') {
    let rects = '';
    for (let y = 0; y < N; y++) {
      let x = 0;
      while (x < N) {
        const c = o[y][x];
        if (!c) { x++; continue; }
        let w = 1; while (x + w < N && o[y][x + w] === c) w++;
        rects += `<rect x="${x}" y="${y}" width="${w}" height="1" fill="${c}"/>`;
        x += w;
      }
    }
    return `<svg class="px" viewBox="${view}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">${rects}</svg>`;
  }

  return { N, MAT, INK, WHITE, MOODS, grid, inb, rect, ell, poly, stamp, onMats, withOutline, shade, dot, eyes, mouth, cheeks, face, toSvg };
})();
