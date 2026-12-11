// 도감 그림의 재료 팔레트. 재료마다 [바탕, 그늘, 밝은 칸] 세 색이다.
// 그림 안의 색이라 화면 토큰(globals.css)이 아니라 여기서 정한다 — 다크 모드에서도 캐릭터 색은 같아야 한다.
// 시안(docs/design/캐릭터카드-2026-12-11/도감/pixel.js)의 MAT 과 같은 값이다.

export const OUTLINE = "#161b26";

export const MAT = {
  ol: [OUTLINE, OUTLINE, OUTLINE],
  // 종족
  skin: ["#f3c7a0", "#d39a73", "#ffe0c4"], elf: ["#f7dcc6", "#d9b08f", "#fff0e2"],
  gob: ["#7cc96a", "#4f9a49", "#a8e08f"], orc: ["#7fa88f", "#557a64", "#a7cbb3"],
  slime: ["#5ec8e8", "#2f8fb8", "#a6ecff"], bone: ["#ece6d6", "#b9ad94", "#fffaf0"],
  ghost: ["#eef3ff", "#b3bedb", "#ffffff"], bot: ["#b9c3cf", "#7f8c9c", "#e3e9ef"],
  fur: ["#f2a65a", "#c27a35", "#ffc98a"], dragon: ["#9b6be0", "#6a43a8", "#c3a0ff"],
  stem: ["#f4ead2", "#cfc1a0", "#fffaf0"], cap: ["#e0534a", "#a8322b", "#ff8a7a"],
  hairB: ["#6b4a33", "#4a3222", "#8c6647"], hairG: ["#f2d16b", "#c9a23c", "#fff0a8"],
  hairR: ["#c8612d", "#94431c", "#e88a52"], hairK: ["#2e3340", "#1e222c", "#454b5c"],
  horn: ["#f2e2b8", "#c9b27f", "#fff6dc"], wing: ["#c3a0ff", "#8f6ad6", "#e2d2ff"],
  screen: ["#20323f", "#20323f", "#20323f"],
  // 옷, 소품
  metal: ["#a9b4c2", "#6e7b8c", "#dde3ea"], blade: ["#e6ecf2", "#9aa6b4", "#ffffff"],
  gold: ["#f2c14e", "#c58f22", "#ffe39a"], leather: ["#9b6a43", "#6b4529", "#c18c5f"],
  wood: ["#a8743f", "#75502a", "#cf9a5f"], red: ["#e0534a", "#a8322b", "#ff8a7a"],
  orange: ["#f08a32", "#b8601a", "#ffb36b"], vest: ["#c9a46a", "#977645", "#e6c58f"],
  shirt: ["#eef1f5", "#c3cad4", "#ffffff"], navy: ["#3a4677", "#252d52", "#56649c"],
  robe: ["#4a78d6", "#2f54a3", "#7aa0ee"], purple: ["#7b4fc9", "#55348f", "#a27ce6"],
  book: ["#8a4b3a", "#5e3024", "#b06a55"], green: ["#3fae6a", "#2a7d4b", "#6fd394"],
  forest: ["#4f8a3c", "#355f28", "#74b05c"], pants: ["#4a5263", "#333946", "#6a7386"],
  boots: ["#6b4a33", "#4a3222", "#8c6647"], pink: ["#f07fb0", "#c2507f", "#ffadd0"],
  potion: ["#ff6fa8", "#c93d78", "#ffa8cb"], glass: ["#cfe9f5", "#8fb8cc", "#ffffff"],
  gem: ["#5ee0f0", "#2a9fb5", "#b5f6ff"], box: ["#c99a62", "#966c3c", "#e6bd88"],
  olive: ["#8a8f4a", "#63672f", "#adb26a"], tweed: ["#a58a64", "#7a6343", "#c7ab82"],
  tan: ["#d8b98a", "#a88a5c", "#f0d6ab"], headset: ["#3a4152", "#262b38", "#566079"],
  gray: ["#9aa3b2", "#6c7586", "#c3cad6"], hood: ["#2f3a5c", "#1f2740", "#47557f"],
  can: ["#9be15d", "#62a62c", "#c8f597"], khaki: ["#d8c08a", "#a8905b", "#f0dcae"],
  lamp: ["#ffd166", "#d9a330", "#fff0b3"], visor: ["#5b6cff", "#3b46c4", "#97a3ff"],
  beret: ["#c0392b", "#8c251b", "#e0675a"], apron: ["#e9dcc0", "#bfae8a", "#fff6e2"],
  redcoat: ["#b8433a", "#842c25", "#d9685f"], white: ["#f6f8fb", "#cdd4de", "#ffffff"],
} as const satisfies Record<string, readonly [string, string, string]>;

export type Mat = keyof typeof MAT;
