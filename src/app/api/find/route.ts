import { findClinics } from "@/lib/clinics";

// 신고 자료에서 이름을 찾는다. GenRank.com API는 부르지 않는다.
export function GET(request: Request) {
  const q = new URL(request.url).searchParams.get("q") ?? "";
  return Response.json(findClinics(q), { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
}
