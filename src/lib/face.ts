// 짠 만큼만 얼굴에 발리는 계산. 화면(Face.tsx)과 공유 그림(og.tsx)이 같이 쓴다.
// 얼굴 그림(public/art/face.webp, 620×780)의 살갗을 5픽셀 칸으로 나누고, 정량(500원어치)이면 모든 칸이 덮인다고 본다.
export const W = 620, H = 780, CELL = 5, COLS = W / CELL, ROWS = H / CELL;
export const BRUSH = 44; // 손가락 두 개 너비

// 머리카락 선, 귀 앞, 턱을 따라 딴 살갗의 테두리
export const SKIN: [number, number][] = [
  [132, 165], [170, 148], [220, 140], [270, 135], [320, 132], [370, 133], [420, 140], [468, 156], [484, 190], [494, 235], [514, 265], [529, 300], [534, 360], [536, 430], [530, 470],
  [519, 515], [509, 565], [497, 612], [466, 662], [415, 710], [375, 742], [320, 753], [260, 745], [215, 710], [156, 662], [121, 612], [110, 560], [102, 510], [86, 460], [78, 410], [78, 310], [86, 290], [110, 265], [124, 235], [126, 195],
];
// 바르지 않는 곳: 눈썹, 감은 눈, 입술 [가운데 x, y, 반지름 x, y]
const HOLES = [[196, 302, 72, 19], [424, 300, 78, 19], [199, 388, 56, 15], [424, 384, 58, 15], [312, 613, 82, 33]];

export const PLACES = ["", "이마", "눈가", "코", "볼", "턱"];
function placeOf(x: number, y: number) {
  if (HOLES.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1)) return 0;
  let inside = false;
  for (let i = 0, j = SKIN.length - 1; i < SKIN.length; j = i++) {
    const [ax, ay] = SKIN[i], [bx, by] = SKIN[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  if (!inside) return 0;
  const side = Math.abs(x - 310);
  return y < 282 ? 1 : side < 62 && y < 538 ? 3 : y < 415 ? 2 : side > 105 && y < 640 ? 4 : 5;
}
/** 칸마다 어디인지(0은 바르지 않는 곳) */
export const CELLS = Uint8Array.from({ length: COLS * ROWS }, (_, i) => placeOf((i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2));
export const TOTAL = CELLS.filter(Boolean).length;

/** part(정량의 몇 배)만큼 짠 크림으로 덮이는 칸 수. 0.95배부터는 정량으로 본다 */
export const cellsOf = (part: number) => (part >= 0.95 ? TOTAL : Math.round(TOTAL * part));
export const percentOf = (part: number) => Math.round((cellsOf(part) / TOTAL) * 100);

/** (x, y)에 손가락을 댄다. 크림이 left칸어치 남았으면 그만큼만 새로 덮고, 덮은 칸 수를 돌려준다 */
export function touch(done: Uint8Array, x: number, y: number, left: number) {
  let used = 0;
  const from = (n: number) => Math.max(0, Math.floor((n - BRUSH) / CELL)), to = (n: number, max: number) => Math.min(max - 1, Math.ceil((n + BRUSH) / CELL));
  for (let r = from(y); r <= to(y, ROWS); r++)
    for (let c = from(x); c <= to(x, COLS) && used < left; c++) {
      const i = r * COLS + c;
      if (CELLS[i] && !done[i] && Math.hypot(c * CELL + CELL / 2 - x, r * CELL + CELL / 2 - y) < BRUSH) (done[i] = 1), used++;
    }
  return used;
}

/** 이마부터 턱까지 좌우로 오가며 바르는 길 */
export const PATH: [number, number][] = [];
for (let y = 165, right = true; y < 765; y += BRUSH * 1.3, right = !right) {
  const row = Math.min(ROWS - 1, Math.round(y / CELL)), cols = [...CELLS.subarray(row * COLS, (row + 1) * COLS).keys()].filter((c) => CELLS[row * COLS + c]);
  const a = (cols[0] ?? 46) * CELL, b = (cols.at(-1) ?? 78) * CELL, steps = Math.ceil((b - a) / 9);
  for (let i = 0; i <= steps; i++) PATH.push([right ? a + ((b - a) * i) / steps : b - ((b - a) * i) / steps, y]);
}

/** part만큼 짠 크림을 이마부터 바른 모습. end는 크림이 떨어진 자리 */
export function spread(part: number) {
  const done = new Uint8Array(CELLS.length);
  let left = cellsOf(part), end = PATH[0];
  for (const p of PATH) {
    if (!left) break;
    left -= touch(done, p[0], p[1], left);
    end = p;
  }
  return { done, end };
}

/** 절반도 덮이지 않은 곳의 이름 */
export function bareOf(done: Uint8Array) {
  const all = PLACES.map(() => 0), wet = PLACES.map(() => 0);
  CELLS.forEach((p, i) => (all[p]++, (wet[p] += done[i])));
  return PLACES.filter((_, p) => p && wet[p] < all[p] / 2);
}

/** 덮인 칸을 가로로 이어 SVG 경로로. 공유 그림과 AI별 얼굴이 쓴다 */
export function outline(done: Uint8Array) {
  let d = "";
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const from = c;
      while (c < COLS && done[r * COLS + c]) c++;
      if (c > from) d += `M${from * CELL} ${r * CELL}h${(c - from) * CELL}v${CELL + 0.5}h-${(c - from) * CELL}z`;
    }
  return d;
}
