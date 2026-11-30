// 단계별 배지 그림(SVG) — 기획안 v0.3 8쪽 "배지 2종" 예시 그림을 따라 그린다(2026-11-30 사용자 "기획서랑 완전 다르네").
//   촘촘한 월계관 두 가지(아래에서 위로), 안쪽 둥근 판(빛이 도는 면), 세로로 선 손전등과 위로 퍼지는 빛, 아래 접힌 꼬리 띠.
//   색: 슈퍼루키는 파랑 판에 옅은 파랑 잎, 명예의 전당은 남색 판에 금색 잎과 금색 손전등(기획안 그대로), 인디는 회청.
// 순수 함수다 — 문자열 SVG 만 만든다. PNG 로 굽는 것은 api/indie/badge 가 한다(글자는 그쪽이 그 위에 얹는다).
import type { BadgeKind } from "@/lib/indie/badge";

/** 그림 좌표계 한 변 */
export const BADGE_VIEW = 240;

type Palette = { leafA: string; leafB: string; ring: string; faceA: string; faceB: string; torch: string; glow: string; ribbonA: string; ribbonB: string; ribbonEnd: string };

const PALETTE: Record<BadgeKind | "locked", Palette> = {
  rookie: { leafA: "#c9d7ff", leafB: "#93adf5", ring: "#d9e3ff", faceA: "#3d6bff", faceB: "#1a3cc4", torch: "#ffffff", glow: "#e6edff", ribbonA: "#3d6bff", ribbonB: "#2450e0", ribbonEnd: "#1a3cc4" },
  fame: { leafA: "#f6d98a", leafB: "#d9a93a", ring: "#f0c862", faceA: "#26306a", faceB: "#10173a", torch: "#f3c75a", glow: "#ffe9a8", ribbonA: "#f3cf6e", ribbonB: "#d9a93a", ribbonEnd: "#9c7320" },
  indie: { leafA: "#d3dbe8", leafB: "#a6b3c8", ring: "#e1e7f0", faceA: "#7484a2", faceB: "#4f5d7a", torch: "#ffffff", glow: "#eef2f8", ribbonA: "#6b7b99", ribbonB: "#56647f", ribbonEnd: "#404b62" },
  locked: { leafA: "#e3e6eb", leafB: "#cdd2da", ring: "#e8ebef", faceA: "#c3c9d2", faceB: "#aab1bc", torch: "#f4f5f7", glow: "#f4f5f7", ribbonA: "#b9c0ca", ribbonB: "#a9b0ba", ribbonEnd: "#959ca7" },
};

/**
 * 월계관 한쪽 가지 — 아래(가운데 가까이)에서 위로 잎이 둘씩(바깥, 안쪽) 붙는다. side 1 오른쪽, -1 왼쪽(거울).
 * 각 θ 는 위에서부터 시계 방향(도). 잎(세로로 긴 타원)은 가지를 따라 위로 눕고(θ - 90), 바깥 잎은 바깥으로 안쪽 잎은 안으로 기운다
 */
function branch(side: -1 | 1, p: Palette): string {
  const cx = BADGE_VIEW / 2;
  const cy = 112;
  const r = 84;
  const steps = 9;
  const from = 160;
  const to = 22;
  const pt = (deg: number, rr: number) => {
    const t = (deg * Math.PI) / 180;
    return { x: cx + side * Math.sin(t) * rr, y: cy - Math.cos(t) * rr };
  };
  const a = pt(from, r);
  const b = pt(to, r);
  const out = [`<path d="M ${a.x.toFixed(1)} ${a.y.toFixed(1)} A ${r} ${r} 0 0 ${side === 1 ? 0 : 1} ${b.x.toFixed(1)} ${b.y.toFixed(1)}" fill="none" stroke="${p.leafB}" stroke-width="2.5" stroke-linecap="round"/>`];
  for (let i = 0; i < steps; i++) {
    const deg = from - (i * (from - to)) / (steps - 1);
    const size = 1 - i * 0.04;
    for (const [off, tilt, fill] of [
      [9, 34, p.leafA],
      [-9, -34, p.leafB],
    ] as const) {
      const c = pt(deg, r + off);
      const rot = side * (deg - 90 + tilt);
      out.push(`<ellipse cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" rx="${(6 * size).toFixed(1)}" ry="${(13 * size).toFixed(1)}" fill="${fill}" transform="rotate(${rot.toFixed(1)} ${c.x.toFixed(1)} ${c.y.toFixed(1)})"/>`);
    }
  }
  return out.join("");
}

/** 세로로 선 손전등 — 위가 넓은 머리, 손잡이에 홈 셋. 위로 퍼지는 빛 */
function torch(p: Palette): string {
  const cx = BADGE_VIEW / 2;
  return [
    `<path d="M ${cx - 26} 62 L ${cx + 26} 62 L ${cx + 40} 40 L ${cx - 40} 40 Z" fill="url(#glow)" opacity="0.55"/>`,
    `<path d="M ${cx - 17} 72 L ${cx + 17} 72 L ${cx + 11} 92 L ${cx - 11} 92 Z" fill="${p.torch}"/>`,
    `<rect x="${cx - 11}" y="94" width="22" height="46" rx="4" fill="${p.torch}"/>`,
    ...[104, 115, 126].map((y) => `<rect x="${cx - 11}" y="${y}" width="22" height="3.5" fill="${p.faceB}" opacity="0.55"/>`),
  ].join("");
}

/** 배지 SVG 한 장. 띠 글자는 넣지 않는다(PNG 굽는 쪽이 한글 글꼴로 얹는다) */
export function badgeSvg(kind: BadgeKind, locked = false): string {
  const p = PALETTE[locked ? "locked" : kind];
  const cx = BADGE_VIEW / 2;
  const ribbonY = 176;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BADGE_VIEW}" height="${BADGE_VIEW}" viewBox="0 0 ${BADGE_VIEW} ${BADGE_VIEW}">
<defs>
<radialGradient id="face" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="${p.faceA}"/><stop offset="1" stop-color="${p.faceB}"/></radialGradient>
<radialGradient id="glow" cx="50%" cy="100%" r="90%"><stop offset="0" stop-color="${p.glow}"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
<linearGradient id="ribbon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.ribbonA}"/><stop offset="1" stop-color="${p.ribbonB}"/></linearGradient>
</defs>
${branch(-1, p)}${branch(1, p)}
<circle cx="${cx}" cy="112" r="64" fill="${p.ring}"/>
<circle cx="${cx}" cy="112" r="58" fill="url(#face)"/>
${torch(p)}
<path d="M 30 ${ribbonY} L 52 ${ribbonY} L 52 ${ribbonY + 30} L 30 ${ribbonY + 30} L 40 ${ribbonY + 15} Z" fill="${p.ribbonEnd}"/>
<path d="M ${BADGE_VIEW - 30} ${ribbonY} L ${BADGE_VIEW - 52} ${ribbonY} L ${BADGE_VIEW - 52} ${ribbonY + 30} L ${BADGE_VIEW - 30} ${ribbonY + 30} L ${BADGE_VIEW - 40} ${ribbonY + 15} Z" fill="${p.ribbonEnd}"/>
<rect x="46" y="${ribbonY - 6}" width="${BADGE_VIEW - 92}" height="34" rx="4" fill="url(#ribbon)"/>
</svg>`;
}

/** 띠 글자 색(배지마다) */
export function badgeRibbonInk(kind: BadgeKind, locked = false): string {
  if (locked) return "#ffffff";
  return kind === "fame" ? "#3b2a05" : "#ffffff";
}
