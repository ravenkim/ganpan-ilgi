// 호출 한도를 지키는 부분. 시간을 인자로 받아서 limits.test.ts에서 그대로 확인한다.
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

  /** 저장된 응답이 나와 실제로는 부르지 않았을 때 센 것을 돌려준다. */
  giveBack(): void {
    this.calls.pop();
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
