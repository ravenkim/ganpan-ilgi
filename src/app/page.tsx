import Link from "next/link";
import { countAll } from "@/lib/count";
import { COINS, COIN_MM, FACE_CM2, daysOf, fullGram, partOf, spfLeft } from "@/lib/dose";
import { CATEGORY_LINK, QUESTIONS, questionLink } from "@/lib/questions";
import { SOURCES } from "@/lib/sources";
import { dayOf, nextWeek, tryWeek, weekLabel } from "@/lib/week";
import { Bottle } from "./Bottle";
import { Dots } from "./Dots";
import { MyDays } from "./MyDays";
import { Empty, Failed, Source } from "./Notice";
import { Products } from "./Products";
import { Quotes } from "./Quotes";
import { Squeeze } from "./Squeeze";

export const metadata = { alternates: { canonical: "/" } };
const KOREA = SOURCES.find((s) => s.id === "korea")!;
export const revalidate = 3600; // 새 측정 주가 확정되면 한 시간 안에 바뀐다

export default async function Home() {
  const { data, why } = await tryWeek(true);
  const all = countAll(data?.rows);
  const tubes = data?.products.filter((p) => p.form === "cream") ?? [], news = tubes.filter((p) => p.fresh);
  const many = (news.length ? news : tubes).slice(0, 6); // 휴대폰에서 길어지지 않게 가나다순 여섯 개만 펴 둔다
  const fresh = data?.products.filter((p) => p.fresh).length;
  const list = data?.products.filter((p) => p.form === "cream").map(({ slug, name, ml, spf, told, dosed, before }) => ({ slug, name, ml: ml ?? 50, guess: !ml, spf, told, dosed, before })) ?? [];
  const now = data?.rows[0];
  // 이번 주 답이 500원보다 작은 동전을 정량이라고 했으면 첫 화면에서 그만큼 짜 볼 수 있게 한다
  const low = now?.doses.find((d) => COINS[d.size] < COIN_MM);
  const loud = all.ais[0]; // 충분히 바르라고만 가장 많이 말한 AI

  return (
    <>
      <Squeeze title="선크림 1cm는 이마에서 끝납니다" intro={(
        <>
          SPF를 적은 AI 답 {all.spf}편, 덜 짜면 몇인지는 <b>{all.less.length}편</b>
          <small><a href={CATEGORY_LINK} target="_blank" rel="noreferrer">GenRank.com</a>, {dayOf(all.to)} 주까지 {all.weeks}주</small>
        </>
      )} items={list} week={now && `${dayOf(now.week)} 주`} coin={low && { name: low.size.replace(" 동전", ""), mm: COINS[low.size], from: `${low.ai}, ${dayOf(now!.week)} 주`, href: questionLink(low.slug) }} />

      <section className="night" id="ai">
        <div className="count">
          <h2>SPF를 적은 AI 답 {all.spf}편, 덜 바르면 몇이 되는지는 {all.less.length}편</h2>
          <Dots total={all.spf} lit={all.label.length} less={all.less.length} />
          <div className="quotes">
            <p className="lead">
              점 하나가 답 한 편입니다. 누르면 그 말을 한 답만 남습니다. 빠진 숫자는 여기서 계산합니다. <a href={KOREA.url} target="_blank" rel="noreferrer">한국 환자 절반(55.3%)이 고른 1cm</a>라면 SPF 50은 {spfLeft(50, partOf(10))}입니다.
            </p>
            <Source when={`${weekLabel(all.from)}부터 ${all.weeks}주 동안 받은 선크림 답 ${all.answers}편`} />
          </div>
        </div>
        <div className="ais">
        <table>
          <caption>{loud.ai}는 ‘충분히 바르세요’가 {loud.vague}편, 얼마인지는 {loud.doses}편</caption>
          <thead>
            <tr>
              <th scope="col">{all.weeks}주 합계</th>
              <th scope="col">답</th>
              <th scope="col">‘충분히’만</th>
              <th scope="col">얼마인지</th>
            </tr>
          </thead>
          <tbody>
            {all.ais.map((a) => (
              <tr key={a.ai}>
                <th scope="row">{a.ai}</th>
                <td>{a.answers}편</td>
                <td>{a.vague}편</td>
                <td>{a.doses}편</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Source when={`${dayOf(all.from)} 주부터 ${dayOf(all.to)} 주까지 더한 수`} />
        </div>
        <div className="quotes">
          <h3>‘충분히’라고만 한 {all.vague.length}편</h3>
          <Quotes list={all.vague.slice(0, 2)} />
        </div>
        <div className="quotes">
          <h3>얼마인지 말한 {all.doses.length}편도 크기가 {all.sizes.length}가지입니다</h3>
          <p className="sizes">
            {all.sizes.map(([size, n]) => (
              <span key={size}>
                {size} <b>{n}편</b>
              </span>
            ))}
          </p>
          <table className="said-coins">
            <caption>AI 말대로 짜면 SPF 50+는</caption>
            <tbody>
              {all.sizes.filter(([size]) => COINS[size]).map(([size, n]) => (
                <tr key={size}>
                  <th scope="row">{size} ({n}편)</th>
                  <td>{spfLeft(50, partOf(COINS[size]))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Source when={`${dayOf(all.to)} 주까지 ${all.weeks}주. SPF는 여기서 계산`} />
          <Quotes list={[...all.doses.filter((d) => COINS[d.size] < COIN_MM), ...all.doses.filter((d) => d.size === all.sizes[0][0])].slice(0, 2)} />
          <Link className="main" href="/ai" prefetch={false}>
            AI가 한 말 모두 읽기
          </Link>
        </div>
      </section>

      <section className="sky" id="tube">
        <h2>쓰던 통이 있으면 거꾸로 재기</h2>
        <p className="lead">언제 뜯었고 얼마나 남았는지만 알면, 그동안 한 번에 몇 g을 발랐는지 나옵니다.</p>
        <Bottle items={list} />
      </section>

      <section className="white" id="products">
        <h2>{fresh ? `지난주 AI 답에 없던 선크림이 ${fresh}개` : "이번 주 AI가 권한 선크림"}</h2>
        {data && !data.products.length ? (
          <Empty week={data.week} what="AI가 권한 선크림이">위의 짜 보기와 통 재기는 그대로 쓸 수 있습니다.</Empty>
        ) : data ? (
          <>
            <p className="lead">
              SPF 50+를 1cm만 짜면 {spfLeft(50, partOf(10))}, <b>SPF 30을 동전만큼 짜면 30</b>입니다. 어느 것을 사든 50ml 한 통은 정량이면 {daysOf(50, fullGram("여성"))}일에 빕니다. <MyDays ml={50} end="." />
            </p>
            <Products list={many} change />
            <Source when={`${dayOf(data.week)} 주에 ${news.length ? "새로 나온 크림" : "나온 크림"} 가운데 가나다순 ${many.length}개. 다음 측정은 ${dayOf(nextWeek(data.week))} 일요일`} />
            <Link className="main" href="/p" prefetch={false}>
              선스틱까지 {data.products.length}개 모두 보기
            </Link>
          </>
        ) : (
          <Failed why={why}>위의 짜 보기와 통 재기는 그대로 쓸 수 있습니다.</Failed>
        )}
      </section>

      <section className="white" id="questions">
        <h2>사람들이 AI에게 묻는 여덟 가지</h2>
        {data && <p className="lead">질문을 누르면 AI마다 무엇을 말했는지 나옵니다.</p>}
        <ul className="asks">
          {QUESTIONS.map((q) => {
            const said = data?.said.filter((s) => s.slug === q.slug);
            return (
              <li key={q.slug}>
                <Link href={`/q/${q.slug}`} prefetch={false}>
                  {q.text}
                </Link>
                {said && (
                  <>
                    <span>SPF를 적은 답 {said.filter((s) => s.spf).length}편</span>
                    <span className="big">
                      양을 말한 답 <strong>{said.filter((s) => s.dose).length}편</strong>
                    </span>
                    <a href={questionLink(q.slug)} target="_blank" rel="noreferrer" aria-label={`${q.text} GenRank.com 답 ${said.length}편 원문`}>
                      GenRank.com 답 {said.length}편 원문
                    </a>
                  </>
                )}
              </li>
            );
          })}
        </ul>
        {data && <Source when={`${dayOf(data.week)} 주에 잰 답`} />}
      </section>

      <section className="yellow" id="how">
        <h2>짠 크기를 SPF로 바꾸는 법</h2>
        <div className="how">
          <div>
            <p>
              SPF는 피부 1㎠에 2mg을 바르고 잰 값입니다. 한국 성인의 얼굴은 여성 {FACE_CM2.여성}㎠, 남성 {FACE_CM2.남성}㎠이니 한 번에 {fullGram("여성").toFixed(2)}~{fullGram("남성").toFixed(2)}g이 필요하고, 한국 피부과에서는 이 양을 500원 동전 크기({COIN_MM}mm)로 가르칩니다. 그래서 짠 크림의 넓이를 동전 넓이와 견줍니다. 1cm는 동전 넓이의 14%라서, 시험한 두께로 바르면 얼굴의 14%에서 끝납니다.
            </p>
            <p>덜 발랐을 때 SPF가 얼마나 줄어드는지는 논문마다 달라서, 가장 낮게 본 값과 가장 높게 본 값을 함께 적습니다. 낮은 쪽은 50을 바른 비율만큼 거듭제곱한 값이고, 높은 쪽은 비율대로 줄인 값입니다. 이 논문들은 1㎠에 0.5mg까지만 쟀으므로, 지름 13mm보다 적게 짠 값은 그 선을 이어 그은 어림입니다.</p>
            <p>얼굴 그림은 눈, 눈썹, 입술을 뺀 정면 넓이를 100으로 놓고 이마부터 칠합니다. 옆얼굴과 굴곡은 세지 않은 어림입니다. 크림을 동전과 같은 두께로 짰다고 보고, 1ml를 1g으로 셉니다. 피부와 제품마다 실제 값은 다릅니다. 특정 제품의 품질을 판단하지 않으며 의료 조언이 아닙니다.</p>
          </div>
          <table>
            <caption>SPF 50+ 제품을 얼굴에 짰을 때</caption>
            <thead>
              <tr>
                <th scope="col">지름</th>
                <th scope="col">SPF</th>
                <th scope="col">50ml 한 통</th>
              </tr>
            </thead>
            <tbody>
              {[10, 13, 16, 20, 23, COIN_MM].map((mm) => (
                <tr key={mm}>
                  <th scope="row">{mm === COIN_MM ? `${mm}mm (동전)` : `${mm}mm`}</th>
                  <td>{spfLeft(50, partOf(mm))}</td>
                  <td>{daysOf(50, fullGram("여성") * partOf(mm))}일</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <details>
          <summary>근거로 쓴 논문과 정부 자료 {SOURCES.length}개</summary>
          <ul className="sources">
            {SOURCES.map((s) => (
              <li key={s.id}>
                {s.what}.{" "}
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.by}
                </a>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </>
  );
}
