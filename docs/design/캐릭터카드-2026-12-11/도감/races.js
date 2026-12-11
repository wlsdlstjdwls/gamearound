// 종족 12 — 몸과 머리 모양, 얼굴 자리, 모자와 소품이 걸리는 자리.
// 그리는 순서(sprite 가 지킨다): back(날개, 꼬리) → body(몸통, 팔다리) → 클래스 옷 → head(머리, 수염) → 클래스 모자 → top(고양이 귀, 용 뿔) → 클래스 소품.
//   머리를 옷 뒤에 그리는 이유: 버섯처럼 얼굴이 어깨까지 내려오는 종족이 옷에 가리지 않게.
//   귀와 뿔을 모자 뒤에 그리는 이유: 모자를 써도 귀가 뚫고 나와야 그 종족으로 읽힌다.
// T: 머리 맨 위 줄, hx0~hx1: 모자가 걸리는 머리 폭, headMats: 머리띠, 고글이 따라갈 재료,
// E: 눈과 입 자리, R/L: 오른손, 왼손, crop: 작은 원에서 쓸 범위(32 기준 viewBox).

const RACES = (() => {
  const { rect, ell, poly, dot, withOutline, face, eyes, mouth, cheeks } = PX;

  const BODY = (g, skin) => {
    rect(g, 11, 19, 20, 26, skin); rect(g, 9, 20, 10, 26, skin); rect(g, 21, 20, 22, 26, skin);
    rect(g, 12, 27, 14, 29, 'pants'); rect(g, 17, 27, 19, 29, 'pants');
    rect(g, 11, 30, 14, 30, 'boots'); rect(g, 17, 30, 20, 30, 'boots');
  };
  const HEAD = (g, m, rx = 8.5) => ell(g, 16, 11.5, rx, 7.5, m);
  const STD = { T: 4, hx0: 8, hx1: 23, E: { lx: 11, rx: 19, y: 11, mouth: 15, cheek: 14 }, R: { x: 22, y: 25 }, L: { x: 9, y: 25 }, crop: '4 0 24 24', clothed: true };

  const list = [
    {
      key: 'human', name: '인간', skin: 'skin', headMats: ['skin', 'hairB'], ...STD, T: 3,
      body(g) { BODY(g, 'skin'); },
      head(g) {
        HEAD(g, 'skin');
        ell(g, 16, 8.5, 9.2, 6, 'hairB', (x, y) => y <= 8);
        rect(g, 7, 8, 8, 13, 'hairB'); rect(g, 23, 8, 24, 13, 'hairB');
        dot(g, [[10, 9], [13, 9], [18, 9], [21, 9]], 'hairB');
      },
      face(o, mood) { face(o, this.E, mood); },
    },
    {
      key: 'elf', name: '엘프', skin: 'elf', headMats: ['elf', 'hairG'], ...STD, T: 3,
      body(g) { BODY(g, 'elf'); },
      head(g) {
        rect(g, 6, 9, 8, 19, 'hairG'); rect(g, 23, 9, 25, 19, 'hairG');
        poly(g, [[9, 10], [2, 3], [5, 11], [9, 13]], 'elf'); poly(g, [[23, 10], [30, 3], [27, 11], [23, 13]], 'elf');
        HEAD(g, 'elf');
        ell(g, 16, 8.5, 9.4, 6, 'hairG', (x, y) => y <= 8);
        dot(g, [[9, 9], [12, 9], [19, 9], [22, 9]], 'hairG');
      },
      face(o, mood) { face(o, this.E, mood); dot(o, [[15, 5], [16, 5]], '#5ee0f0'); },
    },
    {
      key: 'dwarf', name: '드워프', skin: 'skin', headMats: ['skin', 'hairR'], ...STD, E: { lx: 11, rx: 19, y: 10, mouth: 16, cheek: 13 },
      body(g) { BODY(g, 'skin'); },
      head(g) {
        HEAD(g, 'skin', 9);
        ell(g, 16, 7.5, 9, 5, 'hairR', (x, y) => y <= 7);
        ell(g, 16, 18, 9, 6.5, 'hairR', (x, y) => y >= 14);
        rect(g, 7, 12, 9, 17, 'hairR'); rect(g, 22, 12, 24, 17, 'hairR');
        rect(g, 15, 13, 16, 14, 'skin');
      },
      face(o, mood) {
        eyes(o, this.E, mood);
        dot(o, [[10, 8], [11, 8], [12, 8], [19, 8], [20, 8], [21, 8]], '#94431c');
        mouth(o, this.E.mouth, mood, '#5a2410');
        cheeks(o, { ...this.E, cheek: 13 });
      },
    },
    {
      key: 'orc', name: '오크', skin: 'orc', headMats: ['orc'], ...STD,
      body(g) { BODY(g, 'orc'); },
      head(g) {
        rect(g, 5, 10, 6, 13, 'orc'); rect(g, 25, 10, 26, 13, 'orc');
        HEAD(g, 'orc', 9.5);
        rect(g, 15, 2, 16, 5, 'hairK');
      },
      face(o, mood) {
        face(o, this.E, mood);
        dot(o, [[10, 9], [11, 9], [12, 9], [19, 9], [20, 9], [21, 9]], '#557a64');
        dot(o, [[13, 14], [13, 15], [18, 14], [18, 15]], '#fffaf0');
      },
    },
    {
      key: 'goblin', name: '고블린', skin: 'gob', headMats: ['gob'], ...STD,
      body(g) { BODY(g, 'gob'); },
      head(g) {
        poly(g, [[9, 9], [1, 5], [3, 11], [9, 14]], 'gob'); poly(g, [[23, 9], [31, 5], [29, 11], [23, 14]], 'gob');
        HEAD(g, 'gob');
      },
      face(o, mood) { face(o, this.E, mood); if (mood !== 'open') dot(o, [[17, 16]], '#ffffff'); },
    },
    {
      key: 'slime', name: '슬라임', skin: 'slime', headMats: ['slime'], ...STD, clothed: false,
      T: 8, hx0: 7, hx1: 24, E: { lx: 11, rx: 19, y: 16, mouth: 20, cheek: 19 }, R: { x: 25, y: 24 }, L: { x: 7, y: 24 }, crop: '4 5 24 24',
      body() {},
      head(g) { ell(g, 16, 19.5, 12.5, 11.5, 'slime', (x, y) => y <= 29); rect(g, 5, 28, 26, 29, 'slime'); },
      face(o, mood) { dot(o, [[8, 13], [8, 14], [9, 12], [10, 11]], '#e6fbff'); face(o, this.E, mood); },
    },
    {
      key: 'skeleton', name: '해골', skin: 'bone', headMats: ['bone'], ...STD, E: { lx: 11, rx: 19, y: 10, mouth: 15, cheek: 14 },
      body(g) { BODY(g, 'bone'); },
      head(g) { HEAD(g, 'bone', 8); rect(g, 12, 16, 19, 18, 'bone'); },
      face(o, mood) {
        const sock = '#2b2533', glow = '#ffd166', { lx, rx, y } = this.E;
        for (const x of [lx - 1, rx - 1]) dot(o, [[x, y], [x + 1, y], [x + 2, y], [x, y + 1], [x + 1, y + 1], [x + 2, y + 1], [x, y + 2], [x + 1, y + 2], [x + 2, y + 2]], sock);
        if (mood === 'grin' || mood === 'wink') { dot(o, [[lx - 1, y + 1], [lx, y], [lx + 1, y + 1]], glow); if (mood === 'grin') dot(o, [[rx - 1, y + 1], [rx, y], [rx + 1, y + 1]], glow); else dot(o, [[rx, y + 1]], glow); }
        else if (mood === 'sleepy' || mood === 'smug') dot(o, [[lx, y + 2], [rx, y + 2]], glow);
        else if (mood === 'star') dot(o, [[lx, y + 1], [rx, y + 1], [lx - 1, y + 1], [lx + 1, y + 1], [lx, y], [lx, y + 2], [rx - 1, y + 1], [rx + 1, y + 1], [rx, y], [rx, y + 2]], glow);
        else dot(o, [[lx, y + 1], [rx, y + 1]], glow);
        if (mood === 'brave') dot(o, [[lx - 1, y], [rx + 1, y]], '#ece6d6');
        if (mood === 'teary') dot(o, [[lx, y + 3], [lx, y + 4]], '#6cc4ff');
        dot(o, [[15, 13], [16, 13]], sock);
        const m = mood === 'open' ? 16 : 15;
        dot(o, [[12, m], [13, m], [14, m], [15, m], [16, m], [17, m], [18, m], [19, m]], sock);
        dot(o, [[13, m + 1], [15, m + 1], [17, m + 1]], '#b9ad94');
        if (mood === 'open') dot(o, [[13, 15], [15, 15], [17, 15]], '#fffaf0');
      },
    },
    {
      key: 'ghost', name: '유령', skin: 'ghost', headMats: ['ghost'], ...STD, clothed: false,
      E: { lx: 11, rx: 19, y: 11, mouth: 15, cheek: 14 }, R: { x: 24, y: 23 }, L: { x: 8, y: 23 }, crop: '4 1 24 24',
      body() {},
      head(g) {
        ell(g, 16, 12, 9, 9, 'ghost'); rect(g, 7, 12, 24, 27, 'ghost');
        for (const x0 of [7, 12, 17, 22]) rect(g, x0, 28, x0 + 2, 28, 'ghost');
        ell(g, 6.5, 20, 2, 2, 'ghost'); ell(g, 25.5, 20, 2, 2, 'ghost');
      },
      face(o, mood) { face(o, this.E, mood); dot(o, [[9, 18], [9, 22], [22, 24]], '#d8e0f5'); },
    },
    {
      key: 'robot', name: '로봇', skin: 'bot', headMats: ['bot'], ...STD,
      body(g) { BODY(g, 'bot'); },
      head(g) {
        rect(g, 16, 1, 16, 3, 'bot');
        rect(g, 6, 9, 7, 12, 'metal'); rect(g, 24, 9, 25, 12, 'metal');
        rect(g, 8, 4, 23, 17, 'bot'); rect(g, 10, 7, 21, 14, 'screen');
      },
      face(o, mood) {
        const glow = '#7df9ff';
        dot(o, [[16, 0]], '#ff6b6b');
        if (mood === 'grin') dot(o, [[11, 10], [12, 9], [13, 9], [14, 10], [17, 10], [18, 9], [19, 9], [20, 10]], glow);
        else if (mood === 'wink') dot(o, [[11, 10], [12, 9], [13, 9], [14, 10], [18, 9], [19, 9], [18, 10], [19, 10]], glow);
        else if (mood === 'sleepy') dot(o, [[11, 10], [12, 10], [13, 10], [18, 10], [19, 10], [20, 10]], glow);
        else if (mood === 'smug') dot(o, [[11, 9], [12, 9], [13, 9], [12, 10], [13, 10], [18, 9], [19, 9], [20, 9], [18, 10], [19, 10]], glow);
        else if (mood === 'star') dot(o, [[12, 8], [11, 9], [12, 9], [13, 9], [12, 10], [19, 8], [18, 9], [19, 9], [20, 9], [19, 10]], '#ffe39a');
        else dot(o, [[12, 9], [13, 9], [12, 10], [13, 10], [18, 9], [19, 9], [18, 10], [19, 10]], glow);
        if (mood === 'brave') dot(o, [[11, 8], [12, 8], [19, 8], [20, 8]], glow);
        if (mood === 'teary') dot(o, [[12, 11], [12, 12]], '#6cc4ff');
        if (mood === 'open') dot(o, [[15, 12], [16, 12], [15, 13], [16, 13]], glow);
        else if (mood === 'smug') dot(o, [[15, 13], [16, 13], [17, 12]], glow);
        else dot(o, [[14, 12], [15, 13], [16, 13], [17, 12]], glow);
        dot(o, [[11, 12], [20, 12]], '#f7a1a1');
      },
    },
    {
      key: 'cat', name: '고양이', skin: 'fur', headMats: ['fur'], ...STD,
      back(g) { rect(g, 23, 22, 24, 27, 'fur'); rect(g, 24, 19, 25, 22, 'fur'); },
      body(g) { BODY(g, 'fur'); },
      head(g) { HEAD(g, 'fur'); },
      top(g) {
        withOutline(g, (t) => { poly(t, [[8.5, 8], [9, 0.5], [14, 5]], 'fur'); poly(t, [[23.5, 8], [23, 0.5], [18, 5]], 'fur'); });
      },
      face(o, mood) {
        dot(o, [[10, 4], [10, 5], [22, 4], [22, 5]], '#ff9fb2');
        dot(o, [[15, 6], [16, 6], [14, 7], [17, 7]], '#c27a35');
        face(o, { ...this.E }, mood);
        dot(o, [[15, 14], [16, 14]], '#ff8fa3');
        dot(o, [[6, 13], [7, 13], [6, 15], [7, 15], [24, 13], [25, 13], [24, 15], [25, 15]], '#161b26');
      },
    },
    {
      key: 'dragon', name: '꼬마 용', skin: 'dragon', headMats: ['dragon'], ...STD, E: { lx: 11, rx: 19, y: 10, mouth: 16, cheek: 13 },
      back(g) {
        withOutline(g, (t) => { poly(t, [[11, 20], [1, 13], [3, 22], [9, 26]], 'wing'); poly(t, [[20, 20], [30, 13], [28, 22], [22, 26]], 'wing'); });
        rect(g, 21, 27, 26, 28, 'dragon'); rect(g, 26, 25, 27, 27, 'dragon');
      },
      body(g) { BODY(g, 'dragon'); },
      head(g) { HEAD(g, 'dragon'); ell(g, 16, 14.5, 5.5, 3.2, 'dragon'); },
      top(g) { withOutline(g, (t) => { poly(t, [[10, 6], [7.5, 0.5], [12.5, 4.5]], 'horn'); poly(t, [[22, 6], [24.5, 0.5], [19.5, 4.5]], 'horn'); }); },
      face(o, mood) { eyes(o, this.E, mood); dot(o, [[14, 14], [17, 14]], '#4a2f7a'); mouth(o, this.E.mouth, mood); cheeks(o, this.E); },
    },
    {
      key: 'mushroom', name: '버섯', skin: 'stem', headMats: ['cap'], ...STD, T: 1, hx0: 9, hx1: 22,
      E: { lx: 11, rx: 19, y: 13, mouth: 17, cheek: 16 },
      body(g) { BODY(g, 'stem'); },
      head(g) {
        ell(g, 16, 15, 7.5, 6, 'stem');
        ell(g, 16, 9, 12, 8, 'cap', (x, y) => y <= 9); rect(g, 5, 10, 26, 10, 'cap');
      },
      face(o, mood) {
        dot(o, [[9, 5], [10, 5], [9, 6], [10, 6], [19, 3], [20, 3], [19, 4], [20, 4], [23, 7], [24, 7], [14, 4], [15, 4]], '#fff6ee');
        face(o, this.E, mood);
      },
    },
  ];
  return Object.fromEntries(list.map((r, i) => [r.key, { ...r, index: i }]));
})();
