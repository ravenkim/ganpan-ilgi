import { entriesOf, icsText } from "@/lib/ics";
import { SITE } from "@/lib/site";

// 브라우저 안에서 만들지 않고 주소로 준다. 그래야 휴대폰이 Content-Type을 보고 달력에 넣을지 물을 수 있다.
export function GET(request: Request) {
  const entries = entriesOf(new URL(request.url).searchParams, SITE);
  if (!entries) return new Response("날짜나 시각이 잘못되었습니다.", { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(icsText(entries, Date.now(), crypto.randomUUID()), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'inline; filename="suncream.ics"', "Cache-Control": "no-store" },
  });
}
