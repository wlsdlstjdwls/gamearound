// 도감 시안 화면 — 192장 카드 목록, 큰 카드 보기, 거르기.
// 카드 틀은 fitin 카드(번호, 등급 꼬리표, 그림, 이름, 소품 설명)에 카드게임의 일반 문법(체력, 기술, 특성, 능력치, 설명 글, 희귀도, 세트 번호)을 얹은 우리 틀이다.
// 특정 카드게임의 고유한 틀(테두리 색 체계, 약점과 저항 줄 등)은 따르지 않는다.

(() => {
  const raceKeys = Object.keys(RACES);
  const classKeys = Object.keys(CLASSES);
  const TOTAL = raceKeys.length * classKeys.length;

  /* ---------- 한 장의 값 ---------- */
  function cardData(rk, ck) {
    const r = RACES[rk], c = CLASSES[ck], wr = WORLD.races[rk], wc = WORLD.classes[ck];
    const no = r.index * classKeys.length + c.index + 1;
    const stats = wc.base.map((v, i) => Math.max(1, Math.min(9, v + wr.mod[i])));
    const hp = Math.round((40 + wc.hp + wr.hp) / 10) * 10;
    const mood = c.moods[(r.index + c.index) % c.moods.length];
    const rare = (no * 37) % 10 === 3; // 시안용: 열 장에 한 장꼴로 레어를 섞어 보여 준다
    return { rk, ck, no, r, c, wr, wc, stats, hp, mood, rare, fam: WORLD.families[c.family],
      name: `${c.name} ${r.name}`, flavor: `${wr.who} ${c.name}. ${wc.lines[r.index % wc.lines.length]}` };
  }
  const pad = (n) => String(n).padStart(3, '0');

  /* ---------- 그림 ---------- */
  const cache = new Map();
  /* 순서: 날개, 꼬리 → 몸 → 옷(몸 있는 종족만) → 머리 → 모자 → 귀, 뿔 → 소품 → 명암 → 얼굴, 무늬 */
  function sprite(rk, ck, mood) {
    const key = `${rk}:${ck}:${mood}`;
    if (cache.has(key)) return cache.get(key);
    const r = RACES[rk], c = CLASSES[ck], g = PX.grid();
    r.back?.(g); r.body(g);
    if (r.clothed) c.cloth(g, r);
    r.head(g); c.hat(g, r); r.top?.(g); c.prop(g, r);
    const o = PX.shade(g);
    r.face(o, mood); c.detail(o, r);
    cache.set(key, o);
    return o;
  }
  const art = (d, crop) => PX.toSvg(sprite(d.rk, d.ck, d.mood), crop, d.name);

  /* 작은 픽셀 아이콘(계열 표시) */
  const ICONS = {
    sword: ['....#', '...#.', '#.#..', '.#...', '#.#..'],
    tag: ['###..', '#.##.', '####.', '.####', '..##.'],
    bubble: ['#####', '#...#', '#####', '.#...', '#....'],
    spark: ['..#..', '.###.', '#####', '.###.', '..#..'],
  };
  const icon = (name, color = 'currentColor') => {
    let r = '';
    ICONS[name].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') r += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
    return `<svg class="ico" viewBox="0 0 5 5" fill="${color}" aria-hidden="true">${r}</svg>`;
  };

  const scene = (d) => `--sky1:${d.wr.sky[0]};--sky2:${d.wr.sky[1]};--ground:${d.wr.ground}`;
  const SPARKS = [[14, 18], [78, 12], [84, 46], [10, 52], [66, 64]];
  const sparks = (d) => (d.rare ? SPARKS.map(([x, y], i) => `<i class="spark" style="left:${x}%;top:${y}%;animation-delay:${i * .35}s"></i>`).join('') : '');

  /* ---------- 큰 카드 ---------- */
  function bigCard(d) {
    const statRow = WORLD.stats.map((s, i) => `<span><small>${s}</small> ${d.stats[i]}</span>`).join('');
    return `<article class="tcg${d.rare ? ' rare' : ''}" aria-label="${d.name} 카드">
      <header class="tcg-top"><h3>${d.name}</h3><span class="tcg-hp"><small>체력</small> ${d.hp}</span></header>
      <div class="tcg-kind">${icon(d.fam.icon)}<span>${d.r.name} | ${d.fam.guild}</span>${d.rare ? '<b class="tag-rare">레어</b>' : ''}</div>
      <div class="tcg-art" style="${scene(d)}">${sparks(d)}<div class="sprite">${art(d)}</div></div>
      <div class="tcg-dex">No.${pad(d.no)} | 키 ${d.wr.height} | 좋아하는 장르 ${d.wc.genre}</div>
      <div class="tcg-body">
        <div class="tcg-move"><b>기술</b><strong>${d.wc.skill[0]}</strong><p>${d.wc.skill[1]}</p></div>
        <div class="tcg-move"><b>특성</b><strong>${d.wr.trait[0]}</strong><p>${d.wr.trait[1]}</p></div>
        <div class="tcg-stats">${statRow}</div>
        <p class="tcg-flavor">${d.flavor}</p>
      </div>
      <footer class="tcg-foot"><span>${d.rare ? '◆ 레어' : '● 일반'}</span><span>${WORLD.set}</span><span>${pad(d.no)}/${TOTAL}</span></footer>
    </article>`;
  }

  /* ---------- 도감 칸(작은 카드) ---------- */
  function tile(d) {
    return `<button type="button" class="tile${d.rare ? ' rare' : ''}" data-r="${d.rk}" data-c="${d.ck}" data-f="${d.c.family}" aria-label="${d.name} 크게 보기">
      <span class="tile-no">No.${pad(d.no)}</span>${d.rare ? '<span class="tile-rare">레어</span>' : ''}
      <span class="tile-art" style="${scene(d)}">${sparks(d)}${art(d)}</span>
      <span class="tile-name">${d.name}</span></button>`;
  }

  /* ---------- 화면 ---------- */
  const all = raceKeys.flatMap((rk) => classKeys.map((ck) => cardData(rk, ck)));

  document.getElementById('featured').innerHTML =
    [all.find((d) => d.rk === 'human' && d.ck === 'warrior'), all.find((d) => d.rk === 'cat' && d.ck === 'saleHunter'),
      all.find((d) => d.rk === 'ghost' && d.ck === 'nightGamer'), { ...all.find((d) => d.rk === 'dragon' && d.ck === 'pixelArtisan'), rare: true }]
      .map(bigCard).join('') +
    `<div class="tcg-back"><div>${backArt()}<p>손전등 도감</p><small>${WORLD.name}</small></div></div>`;

  const famChips = [['all', '전체'], ...Object.entries(WORLD.families).map(([k, f]) => [k, f.name]), ['rare', '레어']];
  document.getElementById('chips').innerHTML = famChips.map(([k, label], i) =>
    `<button type="button" class="chip" data-k="${k}" aria-pressed="${i === 0}">${label}</button>`).join('') +
    `<select id="race" aria-label="종족 고르기"><option value="all">모든 종족</option>${raceKeys.map((k) => `<option value="${k}">${RACES[k].name}</option>`).join('')}</select>`;

  const dex = document.getElementById('dex');
  dex.innerHTML = all.map(tile).join('');
  const count = document.getElementById('count');

  let fam = 'all', race = 'all';
  function apply() {
    let n = 0;
    dex.querySelectorAll('.tile').forEach((t) => {
      const d = all.find((x) => x.rk === t.dataset.r && x.ck === t.dataset.c);
      const show = (fam === 'all' || (fam === 'rare' ? d.rare : d.c.family === fam)) && (race === 'all' || d.rk === race);
      t.hidden = !show; if (show) n++;
    });
    count.textContent = `${n}장`;
  }
  document.getElementById('chips').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    fam = b.dataset.k;
    document.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
    apply();
  });
  document.getElementById('race').addEventListener('change', (e) => { race = e.target.value; apply(); });
  apply();

  /* 큰 카드 보기 */
  const modal = document.getElementById('modal'), slot = document.getElementById('modal-card');
  let lastFocus = null;
  dex.addEventListener('click', (e) => {
    const t = e.target.closest('.tile'); if (!t) return;
    lastFocus = t;
    slot.innerHTML = bigCard(all.find((x) => x.rk === t.dataset.r && x.ck === t.dataset.c));
    modal.hidden = false; document.getElementById('close').focus();
  });
  const close = () => { modal.hidden = true; lastFocus?.focus(); };
  document.getElementById('close').addEventListener('click', close);
  modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) close(); });

  /* 카드 뒷면: 픽셀 손전등 */
  function backArt() {
    const g = PX.grid();
    PX.rect(g, 12, 8, 19, 10, 'metal'); PX.rect(g, 13, 11, 18, 12, 'metal'); PX.rect(g, 14, 13, 17, 22, 'bot'); PX.rect(g, 14, 15, 17, 15, 'leather');
    const o = PX.shade(g);
    PX.dot(o, [[15, 3], [16, 3], [15, 4], [16, 4], [10, 5], [11, 6], [21, 5], [20, 6]], '#f2c14e');
    PX.dot(o, [[13, 9], [14, 9], [15, 9], [16, 9], [17, 9], [18, 9]], '#fff6c8');
    return PX.toSvg(o, '4 0 24 24', '손전등');
  }
})();
