// 클래스 16(계열 4 × 4) — 옷(몸이 있는 종족만), 모자, 손 소품, 그 위에 찍는 무늬, 표정 후보 셋.
// 표정은 종족과 클래스 번호로 후보 셋 중 하나를 고른다(같은 클래스라도 종족마다 표정이 달라진다).
// 십자 무늬는 쓰지 않는다(종교 상징으로 읽힌다, 2026-12-11). 힐러 표시는 하트다.

const CLASSES = (() => {
  const { rect, ell, poly, stamp, onMats, withOutline, dot } = PX;
  const hw = (r) => (r.hx1 - r.hx0) / 2;
  const sleeves = (g, m, y1 = 24) => { rect(g, 9, 20, 10, y1, m); rect(g, 21, 20, 22, y1, m); };
  const robe = (g, m) => { rect(g, 10, 19, 21, 28, m); sleeves(g, m); };
  /* 둥근 모자 몸통: 머리 위에 반타원 */
  const dome = (t, r, m, extra = 1.5, h = 6, cut = 4) => ell(t, 16, r.T + 5, hw(r) + extra, h, m, (x, y) => y <= r.T + cut);
  /* 두건: 머리 위 반타원 + 양옆으로 늘어진 천 */
  const hood = (g, r, m) => withOutline(g, (t) => {
    ell(t, 16, r.T + 6, hw(r) + 2.5, 7.5, m, (x, y) => y <= r.T + 5);
    rect(t, r.hx0 - 1, r.T + 5, r.hx0, r.T + 11, m); rect(t, r.hx1, r.T + 5, r.hx1 + 1, r.T + 11, m);
  });
  const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

  const list = [
    /* ---------- 모험 ---------- */
    {
      key: 'warrior', name: '전사', family: 'adventure', moods: ['brave', 'grin', 'smug'],
      cloth(g) { rect(g, 11, 19, 20, 24, 'metal'); rect(g, 11, 25, 20, 26, 'leather'); ell(g, 10.5, 20.5, 2.6, 2.2, 'metal'); ell(g, 21.5, 20.5, 2.6, 2.2, 'metal'); },
      hat(g, r) {
        const T = r.T;
        withOutline(g, (t) => { dome(t, r, 'metal'); rect(t, r.hx0 - 1, T + 5, r.hx1 + 1, T + 6, 'metal'); rect(t, 15, T + 7, 16, T + 8, 'metal'); });
        withOutline(g, (t) => { rect(t, 15, T - 4, 16, T - 1, 'red'); rect(t, 17, T - 4, 18, T - 3, 'red'); });
      },
      prop(g, { R, L }) {
        withOutline(g, (t) => { rect(t, R.x + 1, R.y - 14, R.x + 2, R.y - 3, 'blade'); rect(t, R.x - 1, R.y - 2, R.x + 4, R.y - 2, 'gold'); rect(t, R.x + 1, R.y - 1, R.x + 2, R.y + 1, 'leather'); });
        withOutline(g, (t) => { rect(t, L.x - 7, L.y - 8, L.x - 1, L.y - 1, 'red'); rect(t, L.x - 6, L.y, L.x - 2, L.y, 'red'); rect(t, L.x - 5, L.y + 1, L.x - 3, L.y + 1, 'red'); });
      },
      detail(o, r) {
        const sx = r.L.x - 4, sy = r.L.y - 5;
        dot(o, [[sx, sy - 2], [sx, sy - 1], [sx - 2, sy], [sx - 1, sy], [sx, sy], [sx + 1, sy], [sx + 2, sy], [sx - 1, sy + 1], [sx, sy + 1], [sx + 1, sy + 1], [sx - 1, sy + 2], [sx + 1, sy + 2]], '#f2c14e');
        if (r.clothed) dot(o, [[15, 25], [16, 25]], '#f2c14e');
      },
    },
    {
      key: 'wizard', name: '마법사', family: 'adventure', moods: ['smug', 'star', 'smile'],
      cloth(g) { robe(g, 'purple'); rect(g, 10, 24, 21, 24, 'gold'); },
      hat(g, r) {
        const T = r.T;
        withOutline(g, (t) => { poly(t, [[r.hx0 + 2, T + 4], [r.hx1 - 1, T + 4], [19, T - 5], [23, T - 7], [14, T - 3]], 'purple'); rect(t, r.hx0 - 2, T + 3, r.hx1 + 2, T + 4, 'purple'); });
      },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x + 1, R.y - 11, R.x + 2, R.y + 4, 'wood'); ell(t, R.x + 2, R.y - 13, 2.7, 2.7, 'gem'); }); },
      detail(o, r) { const T = r.T; dot(o, [[16, T - 1], [15, T], [16, T], [17, T], [16, T + 1]], '#f2c14e'); dot(o, [[r.R.x + 1, r.R.y - 14]], '#ffffff'); },
    },
    {
      key: 'archer', name: '궁수', family: 'adventure', moods: ['brave', 'wink', 'smile'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'forest'); rect(g, 11, 24, 20, 24, 'leather'); },
      hat(g, r) { hood(g, r, 'forest'); withOutline(g, (t) => rect(t, r.hx1 - 2, r.T - 3, r.hx1 - 1, r.T + 1, 'red')); },
      prop(g, { L }) {
        withOutline(g, (t) => ell(t, L.x - 1, L.y - 5, 4.5, 7.5, 'wood', (x, y) => {
          const dx = (x + .5 - (L.x - 1)) / 3.3, dy = (y + .5 - (L.y - 5)) / 6.3;
          return x <= L.x - 2 && dx * dx + dy * dy >= 1;
        }));
      },
      detail(o, r) {
        const { L } = r;
        for (let y = L.y - 11; y <= L.y + 1; y++) dot(o, [[L.x - 2, y]], '#e9edf2');
        if (r.clothed) dot(o, [[12, 20], [13, 21], [14, 22], [15, 23]], '#6b4529');
      },
    },
    {
      key: 'healer', name: '힐러', family: 'adventure', moods: ['smile', 'wink', 'teary'],
      cloth(g) { robe(g, 'white'); },
      hat(g, r) { withOutline(g, (t) => { dome(t, r, 'white', 1.5, 6, 3); rect(t, r.hx0, r.T + 4, r.hx1, r.T + 4, 'white'); }); },
      prop(g, { R }) {
        withOutline(g, (t) => { rect(t, R.x + 2, R.y - 8, R.x + 3, R.y - 7, 'glass'); ell(t, R.x + 3, R.y - 3.5, 3.4, 3.6, 'potion'); rect(t, R.x + 2, R.y - 9, R.x + 3, R.y - 9, 'leather'); });
      },
      detail(o, r) {
        const x = 14, y = r.T;
        dot(o, [[x, y], [x + 2, y], [x - 1 + 0, y + 1], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x + 3, y + 1], [x, y + 2], [x + 1, y + 2], [x + 2, y + 2], [x + 1, y + 3]].map(([a, b]) => [a + 0, b]), '#f07fb0');
        dot(o, [[r.R.x + 1, r.R.y - 5]], '#ffffff');
        if (r.clothed) dot(o, [[11, 19], [12, 20], [13, 21], [14, 22], [15, 23], [16, 24]], '#f07fb0');
      },
    },
    /* ---------- 세일 ---------- */
    {
      key: 'saleHunter', name: '세일 헌터', family: 'sale', moods: ['grin', 'star', 'smug'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'shirt'); rect(g, 11, 19, 13, 26, 'vest'); rect(g, 18, 19, 20, 26, 'vest'); sleeves(g, 'shirt', 22); },
      hat(g, r) { withOutline(g, (t) => { dome(t, r, 'orange', 1); rect(t, r.hx1 - 3, r.T + 5, r.hx1 + 5, r.T + 5, 'orange'); }); },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x, R.y - 6, R.x + 6, R.y - 1, 'orange'); rect(t, R.x - 1, R.y - 5, R.x - 1, R.y - 2, 'orange'); }); },
      detail(o, r) {
        const x = r.R.x + 2, y = r.R.y - 5;
        dot(o, [[x, y], [x + 3, y], [x + 2, y + 1], [x + 1, y + 2], [x, y + 3], [x + 3, y + 3]], '#ffffff');
        dot(o, [[r.R.x, r.R.y - 4]], '#161b26');
        if (r.clothed) dot(o, [[19, 23], [12, 22]], '#977645');
      },
    },
    {
      key: 'wishCollector', name: '찜 수집가', family: 'sale', moods: ['star', 'smile', 'wink'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'pink'); rect(g, 14, 19, 17, 26, 'shirt'); sleeves(g, 'pink'); },
      hat(g, r) { withOutline(g, (t) => { ell(t, 13, r.T + 1, 2.4, 1.9, 'pink'); ell(t, 19, r.T + 1, 2.4, 1.9, 'pink'); rect(t, 15, r.T, 16, r.T + 2, 'pink'); }); },
      prop(g, { R }) { withOutline(g, (t) => stamp(t, R.x - 1, R.y - 7, HEART, 'red')); },
      detail(o, r) {
        dot(o, [[r.R.x + 1, r.R.y - 6], [r.R.x, r.R.y - 5]], '#ffffff');
        if (r.clothed) dot(o, [[15, 21], [16, 21], [15, 24], [16, 24]], '#f07fb0');
      },
    },
    {
      key: 'bundleHunter', name: '번들 사냥꾼', family: 'sale', moods: ['grin', 'brave', 'open'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'olive'); },
      hat(g, r) { onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, r.T, r.T + 4, 'olive'); withOutline(g, (t) => { rect(t, r.hx1 + 1, r.T + 4, r.hx1 + 2, r.T + 5, 'olive'); rect(t, r.hx1 + 2, r.T + 6, r.hx1 + 3, r.T + 6, 'olive'); }); },
      prop(g, { R }) {
        withOutline(g, (t) => rect(t, R.x - 1, R.y - 3, R.x + 5, R.y + 1, 'box'));
        withOutline(g, (t) => rect(t, R.x, R.y - 8, R.x + 4, R.y - 4, 'box'));
        withOutline(g, (t) => rect(t, R.x + 1, R.y - 12, R.x + 3, R.y - 9, 'box'));
      },
      detail(o, r) {
        const { R } = r;
        for (const [x, y0, y1] of [[R.x + 2, R.y - 3, R.y + 1], [R.x + 2, R.y - 8, R.y - 4], [R.x + 2, R.y - 12, R.y - 9]]) for (let y = y0; y <= y1; y++) dot(o, [[x, y]], '#e9d6a6');
        if (r.clothed) dot(o, [[12, 21], [13, 21], [18, 21], [19, 21], [12, 22], [19, 22]], '#63672f');
      },
    },
    {
      key: 'priceJudge', name: '최저가 감별사', family: 'sale', moods: ['smug', 'brave', 'star'],
      cloth(g) { rect(g, 10, 19, 21, 27, 'tan'); sleeves(g, 'tan'); rect(g, 10, 23, 21, 23, 'leather'); },
      hat(g, r) { withOutline(g, (t) => { dome(t, r, 'tweed', 1.5, 6, 4); rect(t, r.hx0 - 2, r.T + 4, r.hx1 + 2, r.T + 4, 'tweed'); }); },
      prop(g, { R }) {
        withOutline(g, (t) => { rect(t, R.x, R.y - 2, R.x + 1, R.y + 1, 'wood'); ell(t, R.x + 3, R.y - 6, 3.7, 3.7, 'gold'); ell(t, R.x + 3, R.y - 6, 2.4, 2.4, 'glass'); });
      },
      detail(o, r) {
        dot(o, [[r.R.x + 2, r.R.y - 7]], '#ffffff');
        dot(o, [[13, r.T + 1], [17, r.T + 1], [15, r.T + 3], [19, r.T + 3]], '#7a6343');
        if (r.clothed) dot(o, [[14, 19], [15, 20], [16, 20], [17, 19]], '#a88a5c');
      },
    },
    /* ---------- 라운지 ---------- */
    {
      key: 'guideMaster', name: '공략 장인', family: 'lounge', moods: ['smile', 'smug', 'star'],
      cloth(g) { robe(g, 'robe'); },
      hat(g, r) {
        withOutline(g, (t) => { ell(t, 16, r.T + 4, hw(r), 4.5, 'navy', (x, y) => y <= r.T + 2); rect(t, r.hx0 - 2, r.T - 1, r.hx1 + 2, r.T, 'navy'); });
        withOutline(g, (t) => rect(t, r.hx1 + 1, r.T + 1, r.hx1 + 1, r.T + 5, 'gold'));
      },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x - 1, R.y - 5, R.x + 5, R.y, 'book'); rect(t, R.x - 1, R.y + 1, R.x + 5, R.y + 1, 'shirt'); }); },
      detail(o, r) {
        const { R, E } = r;
        dot(o, [[R.x + 2, R.y - 4], [R.x + 1, R.y - 3], [R.x + 3, R.y - 3], [R.x + 2, R.y - 2]], '#f2c14e');
        dot(o, [[16, r.T - 2]], '#f2c14e');
        if (r.clothed) dot(o, [[14, 19], [15, 20], [16, 20], [17, 19]], '#eef1f5');
        if (r.key !== 'robot' && r.key !== 'skeleton') {
          const fr = [];
          for (const x0 of [E.lx - 1, E.rx - 1]) {
            for (let x = x0; x <= x0 + 3; x++) fr.push([x, E.y - 1], [x, E.y + 3]);
            for (let y = E.y; y <= E.y + 2; y++) fr.push([x0, y], [x0 + 3, y]);
          }
          for (let x = E.lx + 3; x <= E.rx - 2; x++) fr.push([x, E.y]);
          dot(o, fr, '#161b26');
        }
      },
    },
    {
      key: 'reviewer', name: '방구석 리뷰어', family: 'lounge', moods: ['open', 'smile', 'wink'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'gray'); sleeves(g, 'gray'); rect(g, 13, 23, 18, 25, 'gray'); },
      hat(g, r) {
        const T = r.T, w = hw(r);
        withOutline(g, (t) => {
          ell(t, 16, T + 6, w + 2, 7.5, 'headset', (x, y) => {
            const dx = (x + .5 - 16) / (w + .6), dy = (y + .5 - (T + 6)) / 6.2;
            return y <= T + 5 && dx * dx + dy * dy > 1;
          });
          rect(t, r.hx0 - 2, T + 6, r.hx0, T + 9, 'headset'); rect(t, r.hx1, T + 6, r.hx1 + 2, T + 9, 'headset');
        });
      },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x - 1, R.y - 7, R.x + 6, R.y - 2, 'white'); rect(t, R.x + 2, R.y - 1, R.x + 3, R.y + 1, 'wood'); }); },
      detail(o, r) {
        const { R } = r;
        for (const x of [R.x, R.x + 2, R.x + 4]) dot(o, [[x, R.y - 5], [x, R.y - 4]], '#f2c14e');
        dot(o, [[R.x + 5, R.y - 5], [R.x + 5, R.y - 4]], '#c3cad4');
        const mx = r.hx0 - 1;
        dot(o, [[mx, r.T + 10], [mx + 1, r.T + 11], [mx + 2, r.T + 11]], '#262b38');
        if (r.clothed) dot(o, [[14, 20], [14, 21], [17, 20], [17, 21]], '#ffffff');
      },
    },
    {
      key: 'nightGamer', name: '밤샘 게이머', family: 'lounge', moods: ['sleepy', 'teary', 'grin'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'hood'); sleeves(g, 'hood', 26); },
      hat(g, r) { hood(g, r, 'hood'); },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x + 1, R.y - 7, R.x + 4, R.y - 1, 'can'); rect(t, R.x + 1, R.y - 8, R.x + 4, R.y - 8, 'metal'); }); },
      detail(o, r) {
        const { R } = r;
        dot(o, [[R.x + 3, R.y - 6], [R.x + 2, R.y - 5], [R.x + 3, R.y - 4], [R.x + 2, R.y - 3]], '#ffffff');
        const zx = Math.min(r.hx1 + 2, 27), zy = Math.max(r.T - 2, 0);
        dot(o, [[zx, zy], [zx + 1, zy], [zx + 2, zy], [zx + 1, zy + 1], [zx, zy + 2], [zx + 1, zy + 2], [zx + 2, zy + 2]], '#cfe0ff');
        if (r.clothed) dot(o, [[14, 20], [14, 21], [17, 20], [17, 21]], '#cfd6df');
      },
    },
    {
      key: 'achievementHunter', name: '업적 사냥꾼', family: 'lounge', moods: ['star', 'grin', 'smug'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'redcoat'); sleeves(g, 'redcoat'); },
      hat(g, r) {
        const T = Math.max(r.T, 3);
        withOutline(g, (t) => { rect(t, 11, T - 1, 20, T + 1, 'gold'); rect(t, 11, T - 3, 11, T - 2, 'gold'); rect(t, 15, T - 4, 16, T - 2, 'gold'); rect(t, 20, T - 3, 20, T - 2, 'gold'); });
      },
      prop(g, { R }) {
        withOutline(g, (t) => {
          rect(t, R.x + 1, R.y - 9, R.x + 5, R.y - 6, 'gold'); rect(t, R.x + 2, R.y - 5, R.x + 4, R.y - 5, 'gold');
          rect(t, R.x + 3, R.y - 4, R.x + 3, R.y - 3, 'gold'); rect(t, R.x + 1, R.y - 2, R.x + 5, R.y - 1, 'gold');
          rect(t, R.x, R.y - 9, R.x, R.y - 7, 'gold'); rect(t, R.x + 6, R.y - 9, R.x + 6, R.y - 7, 'gold');
        });
      },
      detail(o, r) {
        const T = Math.max(r.T, 3);
        dot(o, [[13, T], [18, T]], '#5ee0f0'); dot(o, [[15, T], [16, T]], '#e0534a');
        dot(o, [[r.R.x + 2, r.R.y - 8]], '#fff6c8');
        if (r.clothed) { dot(o, [[13, 20], [14, 20]], '#4a78d6'); dot(o, [[13, 21], [14, 21], [13, 22], [14, 22]], '#f2c14e'); dot(o, [[17, 20]], '#3fae6a'); dot(o, [[17, 21], [17, 22]], '#f2c14e'); }
      },
    },
    /* ---------- 인디 ---------- */
    {
      key: 'indieExplorer', name: '인디 탐험가', family: 'indie', moods: ['open', 'smile', 'brave'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'khaki'); sleeves(g, 'khaki', 22); },
      hat(g, r) { withOutline(g, (t) => { dome(t, r, 'khaki', 1, 6, 4); rect(t, r.hx0 - 3, r.T + 5, r.hx1 + 3, r.T + 5, 'khaki'); }); },
      prop(g, { R }) {
        withOutline(g, (t) => {
          rect(t, R.x + 2, R.y - 10, R.x + 4, R.y - 10, 'metal'); rect(t, R.x + 1, R.y - 8, R.x + 5, R.y - 8, 'metal');
          rect(t, R.x + 1, R.y - 7, R.x + 5, R.y - 2, 'lamp'); rect(t, R.x + 1, R.y - 1, R.x + 5, R.y - 1, 'metal');
          rect(t, R.x + 2, R.y - 9, R.x + 2, R.y - 9, 'metal'); rect(t, R.x + 4, R.y - 9, R.x + 4, R.y - 9, 'metal');
        });
      },
      detail(o, r) {
        const { R } = r;
        for (let y = R.y - 7; y <= R.y - 2; y++) dot(o, [[R.x + 3, y]], '#6e7b8c');
        dot(o, [[R.x + 2, R.y - 5], [R.x + 4, R.y - 5]], '#ffffff');
        dot(o, Array.from({ length: r.hx1 - r.hx0 + 1 }, (_, i) => [r.hx0 + i, r.T + 4]).filter(([x]) => x > r.hx0 && x < r.hx1), '#7a5c32');
        if (r.clothed) for (let y = 19; y <= 26; y++) dot(o, [[12, y], [19, y]], '#6b4529');
      },
    },
    {
      key: 'betaTester', name: '선행 체험단', family: 'indie', moods: ['star', 'open', 'smile'],
      cloth(g) { robe(g, 'white'); },
      hat(g, r) {
        onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, r.T + 3, r.T + 3, 'headset');
        withOutline(g, (t) => { rect(t, 11, r.T + 2, 14, r.T + 4, 'visor'); rect(t, 17, r.T + 2, 20, r.T + 4, 'visor'); });
      },
      prop(g, { R }) { withOutline(g, (t) => { rect(t, R.x, R.y - 8, R.x + 5, R.y, 'wood'); rect(t, R.x + 1, R.y - 7, R.x + 4, R.y - 1, 'white'); rect(t, R.x + 2, R.y - 9, R.x + 3, R.y - 9, 'metal'); }); },
      detail(o, r) {
        const { R } = r;
        dot(o, [[R.x + 1, R.y - 5], [R.x + 2, R.y - 4], [R.x + 3, R.y - 5], [R.x + 4, R.y - 6]], '#3fae6a');
        dot(o, [[R.x + 1, R.y - 2], [R.x + 2, R.y - 2], [R.x + 3, R.y - 2]], '#9aa3b2');
        dot(o, [[12, r.T + 3], [18, r.T + 3]], '#d8ddff');
        if (r.clothed) dot(o, [[12, 21], [12, 22], [12, 23], [13, 21], [13, 22], [12, 24]], '#5b6cff');
      },
    },
    {
      key: 'speedrunner', name: '스피드러너', family: 'indie', moods: ['open', 'brave', 'grin'],
      cloth(g, r) {
        rect(g, 11, 19, 20, 25, 'green'); sleeves(g, 'green');
        rect(g, 11, 26, 20, 27, 'pants'); rect(g, 12, 28, 14, 29, r.skin); rect(g, 17, 28, 19, 29, r.skin);
        rect(g, 11, 30, 14, 30, 'shirt'); rect(g, 17, 30, 20, 30, 'shirt');
      },
      hat(g, r) {
        const T = r.T + 4;
        onMats(g, r.headMats, r.hx0 - 1, r.hx1 + 1, T, T + 1, 'red');
        withOutline(g, (t) => { rect(t, r.hx0 - 3, T + 2, r.hx0 - 1, T + 2, 'red'); rect(t, r.hx0 - 4, T + 3, r.hx0 - 3, T + 3, 'red'); });
      },
      prop(g, { R }) { withOutline(g, (t) => { ell(t, R.x + 3.5, R.y - 1.5, 3.7, 3.7, 'gold'); rect(t, R.x + 3, R.y - 7, R.x + 4, R.y - 6, 'gold'); }); },
      detail(o, r) {
        const cx = r.R.x + 3, cy = r.R.y - 2;
        dot(o, [[cx - 1, cy - 1], [cx, cy - 1], [cx + 1, cy - 1], [cx - 1, cy], [cx + 1, cy], [cx - 1, cy + 1], [cx, cy + 1], [cx + 1, cy + 1], [cx + 2, cy], [cx - 2, cy], [cx, cy - 2], [cx, cy + 2]], '#ffffff');
        dot(o, [[cx, cy], [cx, cy - 1], [cx + 1, cy]], '#161b26');
        if (r.clothed) { dot(o, [[15, 19], [15, 20], [15, 21], [15, 22], [15, 23], [15, 24]], '#cfd6df'); dot(o, [[11, 21], [11, 22], [20, 21], [20, 22]], '#ffffff'); dot(o, [[13, 30], [18, 30]], '#e0534a'); }
      },
    },
    {
      key: 'pixelArtisan', name: '도트 장인', family: 'indie', moods: ['wink', 'smile', 'star'],
      cloth(g) { rect(g, 11, 19, 20, 26, 'navy'); sleeves(g, 'navy', 22); rect(g, 12, 21, 19, 27, 'apron'); },
      hat(g, r) { withOutline(g, (t) => { ell(t, 15, r.T + 3, hw(r) + 1, 3.2, 'beret', (x, y) => y <= r.T + 4); rect(t, 15, r.T - 1, 15, r.T - 1, 'beret'); }); },
      prop(g, { R }) {
        withOutline(g, (t) => ell(t, R.x + 3, R.y - 3, 4, 3, 'wood'));
        withOutline(g, (t) => { rect(t, R.x + 6, R.y - 11, R.x + 6, R.y - 5, 'wood'); rect(t, R.x + 6, R.y - 12, R.x + 6, R.y - 12, 'red'); });
      },
      detail(o, r) {
        const { R } = r;
        dot(o, [[R.x + 1, R.y - 4]], '#e0534a'); dot(o, [[R.x + 3, R.y - 5]], '#4a78d6'); dot(o, [[R.x + 5, R.y - 4]], '#f2c14e'); dot(o, [[R.x + 2, R.y - 2]], '#3fae6a');
        dot(o, [[R.x + 4, R.y - 2]], '#75502a');
        if (r.clothed) dot(o, [[13, 23], [18, 25], [16, 22]], '#e0534a'), dot(o, [[14, 26], [17, 22]], '#4a78d6');
      },
    },
  ];
  return Object.fromEntries(list.map((c, i) => [c.key, { ...c, index: i }]));
})();
