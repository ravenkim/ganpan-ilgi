// 달력 파일(RFC 5545). 시각에는 시간대를 붙이지 않는다: 어느 나라에 있든 그 휴대폰의 아침에 울린다.
export type Entry = { day: string; title: string; note: string; time?: string; times?: number };

const flat = (day: string) => day.replaceAll("-", "");
const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n").replace(/[\x00-\x1f\x7f]/g, "");

/** 한 줄은 75옥텟까지. 넘으면 글자 가운데를 자르지 않고 접는다. */
export function fold(line: string) {
  let out = "", size = 0;
  for (const c of line) {
    const n = Buffer.byteLength(c);
    if (size + n > 75) (out += "\r\n "), (size = 1);
    out += c;
    size += n;
  }
  return out;
}

export const icsText = (entries: Entry[], stamp: number, id: string) =>
  [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//obaekwon//KO",
    ...entries.flatMap(({ day, title, note, time, times = 1 }, i) => [
      "BEGIN:VEVENT", `UID:${id}-${i}@obaekwon`, `DTSTAMP:${new Date(stamp).toISOString().replace(/[-:]|\.\d+/g, "")}`,
      ...(time ? [`DTSTART:${flat(day)}T${time.replace(":", "")}00`, "DURATION:PT5M", `RRULE:FREQ=DAILY;COUNT=${times}`] : [`DTSTART;VALUE=DATE:${flat(day)}`]),
      `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(note)}`,
      ...(time ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe(title)}`, "TRIGGER:PT0M", "END:VALARM"] : []),
      "END:VEVENT",
    ]),
    "END:VCALENDAR", "",
  ].map(fold).join("\r\n");

const isDay = (v: string | null): v is string => /^20\d\d-\d\d-\d\d$/.test(v ?? "") && !Number.isNaN(Date.parse(v!)) && new Date(v!).toISOString().startsWith(v!);

/** 주소의 값으로 일정을 만든다: end(통이 비는 날), name(선크림), from과 time(7일 알림을 시작할 날과 시각). 잘못된 값이면 null */
export function entriesOf(q: URLSearchParams, site: string): Entry[] | null {
  const end = q.get("end"), from = q.get("from"), time = q.get("time");
  const name = (q.get("name") ?? "").trim().slice(0, 60) || "내 선크림";
  if (!isDay(end) || (from !== null && !(isDay(from) && /^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? "")))) return null;
  return [
    ...(from ? [{ day: from, time: time!, times: 7, title: "선크림 500원 동전만큼", note: `평소만큼 짜서 재 보기: ${site}` }] : []),
    { day: end, title: `${name} 다 써야 하는 날`, note: "이날까지 통이 비지 않았다면 정량보다 덜 바른 것입니다." },
  ];
}
