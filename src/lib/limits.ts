// 호출 한도를 지키는 부분. 시간을 인자로 받아서 check.test.ts에서 그대로 확인한다.
// 한도(문서 기준): 기본 키 분당 10건, 공모전 등록 키 분당 30건. 일요일(KST)에는 공모전 키도 분당 10건.

const KST = 9 * 3_600_000;
const DAY = 86_400_000;

export const isSundayKST = (now: number) => new Date(now + KST).getUTCDay() === 0;

/** 다음 KST 자정까지 남은 ms. 하루 한도는 KST 달력 기준으로 풀린다. */
export const msToKstMidnight = (now: number) => DAY - ((now + KST) % DAY);

type Headers = { get(name: string): string | null };

export class Limiter {
  private calls: number[] = [];
  private blockedUntil = 0;
  private perMinute: number;

  // 처음에는 기본 한도로 시작하고, 응답의 X-RateLimit-Limit을 보고 실제 한도로 맞춘다
  constructor(perMinute = 10) {
    this.perMinute = perMinute;
  }

  /** 지금 불러도 되면 호출 1건을 세고 0을, 아니면 기다려야 할 ms를 돌려준다. */
  take(now: number): number {
    if (now < this.blockedUntil) return this.blockedUntil - now;
    const limit = isSundayKST(now) ? Math.min(this.perMinute, 10) : this.perMinute;
    this.calls = this.calls.filter((t) => now - t < 60_000);
    if (this.calls.length >= limit) return this.calls[0] + 60_000 - now;
    this.calls.push(now);
    return 0;
  }

  /** 응답 상태와 헤더를 읽어 다음 호출이 가능한 시각을 정한다. */
  note(status: number, headers: Headers, now: number): void {
    const number = (name: string) => {
      const value = headers.get(name);
      return value === null || value === "" ? null : Number(value);
    };
    const limit = number("x-ratelimit-limit");
    if (limit) this.perMinute = limit;

    if (status === 429) {
      this.blockedUntil = now + (number("retry-after") ?? 60) * 1000;
    } else if (number("x-quota-remaining") === 0 || number("x-quota-month-remaining") === 0) {
      // 하루(또는 한 달) 한도를 다 썼다. 자정에 다시 시도하고, 한 달 한도라면 그때 429의 Retry-After를 따른다
      this.blockedUntil = now + msToKstMidnight(now);
    } else if (number("x-ratelimit-remaining") === 0) {
      this.blockedUntil = (number("x-ratelimit-reset") ?? now / 1000 + 60) * 1000;
    }
  }
}

// 공개 주소에서 한 사람이 모두의 한도를 다 쓰지 못하게 하는 상한 두 가지.
// 지역을 새로 열 때 나가는 호출만 센다(저장해 둔 지역을 다시 여는 것과 측정 주 확인은 세지 않는다).
// 지역은 72곳이고 한 주에 두 번(이번 주, 지난주)만 받으면 되므로 평소에는 닿지 않는다.
export const VISITOR_CALLS_PER_HOUR = 40; // 지역 하나에 이번 주와 지난주, 두 번
export const NEW_CALLS_PER_DAY = 400;
export const NEW_CALLS_PER_SUNDAY = 80; // 일요일 하루 한도는 100건
const HOUR = 3_600_000;

// 서버 인스턴스의 메모리에만 센다. 인스턴스가 여럿이면 상한도 인스턴스 수만큼 늘어나므로,
// 그때는 공유 저장소에 세거나 호스팅의 방문자별 제한 기능으로 바꾼다.
export class Budget {
  private byVisitor = new Map<string, number[]>();
  private day = "";
  private today = 0;

  /** 새 호출 1건을 세고 null을, 상한에 닿았으면 어느 상한인지와 기다릴 ms를 돌려준다. */
  take(visitor: string, now: number): { kind: "visitor" | "cap"; waitMs: number } | null {
    const day = new Date(now + KST).toISOString().slice(0, 10);
    if (day !== this.day) [this.day, this.today] = [day, 0];
    if (this.today >= (isSundayKST(now) ? NEW_CALLS_PER_SUNDAY : NEW_CALLS_PER_DAY)) return { kind: "cap", waitMs: msToKstMidnight(now) };
    const recent = (this.byVisitor.get(visitor) ?? []).filter((t) => now - t < HOUR);
    if (recent.length >= VISITOR_CALLS_PER_HOUR) return { kind: "visitor", waitMs: recent[0] + HOUR - now };
    if (this.byVisitor.size > 5000) this.byVisitor.clear(); // 메모리 상한. 비워도 하루 상한은 남는다
    this.byVisitor.set(visitor, [...recent, now]);
    this.today += 1;
    return null;
  }

  /** 세어 둔 호출이 실제로는 나가지 않았을 때(분당 한도에 걸림) 1건을 되돌린다. */
  refund(visitor: string): void {
    this.byVisitor.get(visitor)?.pop();
    this.today = Math.max(0, this.today - 1);
  }
}
