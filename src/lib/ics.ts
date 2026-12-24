// 달력 파일(iCalendar). time이 있으면 그 시각부터 times일 동안 날마다 알리고, 없으면 하루 일정이다.
type Entry = { day: string; title: string; note: string; time?: string; times?: number };

const flat = (day: string) => day.replaceAll("-", "");
const safe = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

export const icsText = (entries: Entry[], stamp: number) =>
  [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//obaekwon//KO",
    ...entries.flatMap(({ day, title, note, time, times = 1 }, i) => [
      "BEGIN:VEVENT", `UID:${stamp}-${i}@obaekwon`, `DTSTAMP:${new Date(stamp).toISOString().replace(/[-:]|\.\d+/g, "")}`,
      ...(time ? [`DTSTART:${flat(day)}T${time.replace(":", "")}00`, "DURATION:PT5M", `RRULE:FREQ=DAILY;COUNT=${times}`] : [`DTSTART;VALUE=DATE:${flat(day)}`]),
      `SUMMARY:${safe(title)}`, `DESCRIPTION:${safe(note)}`,
      ...(time ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe(title)}`, "TRIGGER:PT0M", "END:VALARM"] : []),
      "END:VEVENT",
    ]),
    "END:VCALENDAR", "",
  ].join("\r\n");

export function saveCalendar(entries: Entry[]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([icsText(entries, Date.now())], { type: "text/calendar" }));
  a.download = "suncream.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
