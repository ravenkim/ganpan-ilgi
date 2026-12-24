// 병의원 이름 하나하나의 주소와 이름 찾기. 자료가 커서(2MB) 서버에서만 읽는다.
import { REGIONS, labelOf, type Region } from "./regions.ts";
import { areaCode, phone, place, readSign, type ClinicRow, type Named, type SignKind } from "./sign.ts";

const flat = (s: string) => s.replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();

// 지역마다 '이름 → 의원'. 같은 이름이 둘이면 뒤의 것에 -2, -3을 붙인다
const byRegion = new Map<string, { row: Map<string, ClinicRow>; slug: Map<string, string> }>();
function index(region: Region) {
  let found = byRegion.get(region.slug);
  if (!found) {
    found = { row: new Map(), slug: new Map() };
    for (const c of region.clinics) {
      const name = c[0].replace(/[^\p{L}\p{N}]/gu, "");
      let slug = name;
      for (let i = 2; found.row.has(slug); i++) slug = `${name}-${i}`;
      found.row.set(slug, c);
      found.slug.set(c[0] + c[1], slug);
    }
    byRegion.set(region.slug, found);
  }
  return found;
}

export const clinicAt = (region: Region, slug: string) => index(region).row.get(slug);
/** key는 신고된 이름 + 주소 */
export function pathOf(region: Region, key: string) {
  const slug = index(region).slug.get(key);
  return slug && `/${region.slug}/${encodeURIComponent(slug)}`;
}

/** AI가 부르지 않은 곳도 같은 모양으로 읽는다 */
export const namedFrom = (region: Region, c: ClinicRow): Named => ({
  name: c[0],
  sign: readSign(c[0]),
  models: [],
  key: c[0] + c[1],
  record: { tel: phone(c[2], areaCode(region.clinics)), place: place(c[1]), doctors: c[3], specialists: c[4] },
  quote: null,
});

export type Hit = { name: string; where: string; path: string; sign: SignKind };
// 좁은 지역(서면, 분당)을 먼저 넣어 두 지역에 다 있는 곳은 좁은 쪽 주소를 쓴다
let all: { hay: string; name: string; hit: Hit }[] | null = null;
function everyClinic() {
  if (all) return all;
  const seen = new Set<string>();
  all = [];
  for (const r of [...REGIONS].sort((a, b) => a.clinics.length - b.clinics.length)) {
    const sido = labelOf(r).split(" ")[0];
    for (const c of r.clinics) {
      const key = c[0] + c[1];
      if (seen.has(key)) continue;
      seen.add(key);
      const where = `${sido} ${place(c[1])}`;
      all.push({ name: flat(c[0]), hay: flat(c[0] + where + c[1]), hit: { name: c[0], where, path: pathOf(r, key)!, sign: readSign(c[0]) } });
    }
  }
  return all;
}

/** 들은 이름으로 찾기. 띄어 쓴 낱말이 이름이나 주소에 모두 있는 곳을, 이름이 가까운 순서로 준다. */
export function findClinics(query: string, limit = 5): Hit[] {
  const words = query.slice(0, 60).split(/\s+/).map(flat).filter(Boolean);
  const whole = words.join("");
  if (whole.length < 2) return [];
  // '밝은피부과'라고 들은 이름은 자료에 '밝은피부과의원'으로 있다. 첫 낱말은 이름에 있어야 한다
  const near = (name: string) => (name === whole || name === `${whole}의원` ? 0 : name.startsWith(words[0]) ? 1 : 2);
  return everyClinic()
    .filter((c) => c.name.includes(whole) || (words.some((w) => c.name.includes(w) && w.length > 1) && words.every((w) => c.hay.includes(w))))
    .sort((a, b) => near(a.name) - near(b.name) || a.name.length - b.name.length || a.hit.where.localeCompare(b.hit.where, "ko"))
    .slice(0, limit)
    .map((c) => c.hit);
}
