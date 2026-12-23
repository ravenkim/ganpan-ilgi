import data from "../data/clinics.json" with { type: "json" };
import type { ClinicRow } from "./sign.ts";

export type Region = { slug: string; id: string; name: string; sido: string | null; clinics: ClinicRow[] };
export const REGIONS = data.regions as unknown as Region[];
export const FACTS = data.facts;
export const AS_OF = `${data.asOf.slice(0, 4)}년 ${Number(data.asOf.slice(5))}월`;
export const LEAF = "services-health-dermatology";

// GenRank.com이 구 전체가 아니라 동네 이름으로 묻는 곳
const TOWN: Record<string, string> = { "busan-seomyeon": "서면", "daejeon-dunsan": "둔산", "gg-dongtan": "동탄", "gg-ilsan": "일산", "gwangju-sangmu": "상무", "incheon-songdo": "송도", "gg-bundang": "분당" };
const SHORT: Record<string, string> = { 경상남도: "경남", 경상북도: "경북", 전라남도: "전남", 충청남도: "충남", 충청북도: "충북" };
const short = (sido: string) => SHORT[sido] ?? sido.replace(/(특별자치시|특별자치도|특별시|광역시|도)$/, "");

export const sidoOf = (r: Region) => short(r.sido ?? r.name);
export const townOf = (r: Region) => TOWN[r.slug] ?? (r.sido ? r.name : `${short(r.name)} 전체`);
/** '광주', '부산 서면', '경기 성남시'처럼 부르는 이름 */
export const labelOf = (r: Region) => (r.sido ? `${short(r.sido)} ${TOWN[r.slug] ?? r.name}` : short(r.name));
