import Link from "next/link";
import { countAll } from "@/lib/count";
import { COIN_MM, FACE_CM2, daysOf, fullGram, partOf, spfLeft } from "@/lib/dose";
import { CATEGORY_LINK, QUESTIONS, questionLink } from "@/lib/questions";
import { SOURCES } from "@/lib/sources";
import { tryWeek, weekLabel } from "@/lib/week";
import { Bottle } from "./Bottle";
import { Dots } from "./Dots";
import { Products } from "./Products";
import { Squeeze } from "./Squeeze";

export const metadata = { alternates: { canonical: "/" } };
export const revalidate = 3600; // 새 측정 주가 확정되면 한 시간 안에 바뀐다

export default async function Home() {
  const { data, why } = await tryWeek(true);
  const all = countAll(data);
  const tubes = data?.products.filter((p) => p.ml && p.form === "cream") ?? [];
  const many = tubes.filter((p) => p.ais.length > 1); // AI 두 곳 이상이 말한 것부터 보인다
  const rest = data?.products.filter((p) => !many.includes(p)) ?? [];
  const now = data && { said: data.said.length, dose: data.said.filter((s) => s.dose).length };

  return (
    <>
      <Squeeze title={<>평소 얼굴에 바르는 만큼 짜 보세요</>} intro={`GenRank.com이 모은 AI 답 ${all.answers}편 중 얼마나 바를지 말한 답은 ${all.doses.length}편입니다.`} />

      <section className="night" id="ai">
        <div className="count">
          <h2>
            AI 답 {all.answers}편 중 {all.doses.length}편만 얼마나 바를지 말했습니다
          </h2>
          <Dots total={all.answers} lit={all.doses.length} label={`AI 답 ${all.answers}편 가운데 ${all.doses.length}편만 바를 양을 말함`} />
          <p className="lead">
            {weekLabel(all.from)}부터 {weekLabel(all.to)}까지 {all.weeks}주 동안 GenRank.com이 선크림을 물어 받은 AI 답 {all.answers}편입니다. {all.spf}편이 SPF를 적었고, 얼굴에 바를 양을 크기나 무게로 말한 답은 노란 점 {all.doses.length}편입니다.
            {now && ` 이번 주는 ${now.said}편 중 ${now.dose}편입니다.`}{" "}
            출처:{" "}
            <a href={CATEGORY_LINK} target="_blank" rel="noreferrer">
              GenRank.com 선케어
            </a>
          </p>
        </div>
        <div className="quotes">
          <h3>말한 {all.doses.length}편 중 {all.sizes[0][1]}편은 {all.sizes[0][0]}, 나머지는 제각각입니다</h3>
          <p className="sizes">
            {all.sizes.map(([size, n]) => (
              <span key={size}>
                {size} <b>{n}편</b>
              </span>
            ))}
          </p>
          <Quotes list={all.doses.slice(0, 4)} />
          <details>
            <summary>나머지 {all.doses.length - 4}편 보기</summary>
            <Quotes list={all.doses.slice(4)} />
          </details>
        </div>
      </section>

      <section className="sky" id="tube">
        <h2>지금 쓰는 통으로 거꾸로 재기</h2>
        <p className="lead">언제 뜯었고 얼마나 남았는지만 알면, 그동안 한 번에 몇 g을 발랐는지 나옵니다.</p>
        <Bottle items={tubes.map(({ name, ml, spf }) => ({ name, ml: ml!, spf }))} />
      </section>

      <section className="white" id="products">
        <h2>이번 주 AI가 권한 선크림, 며칠이면 비어야 하나</h2>
        {data ? (
          <>
            <p className="lead">
              {weekLabel(data.week)}에 잰 AI 답에서 용량을 알 수 있고 AI 두 곳 이상이 말한 {many.length}개입니다. 하루 한 번 얼굴에만 정량을 바를 때의 날수이고, 순서는 가나다순입니다. 출처:{" "}
              <a href={CATEGORY_LINK} target="_blank" rel="noreferrer">
                GenRank.com 선케어
              </a>
            </p>
            <Products list={many} />
            <details>
              <summary>한 곳만 말했거나 용량을 모르는 제품, 선스틱과 스프레이까지 {rest.length}개 더 보기</summary>
              <Products list={rest} />
            </details>
          </>
        ) : (
          <p className="lead" role="alert">
            {why} 위의 짜 보기와 통 재기는 그대로 쓸 수 있습니다.
          </p>
        )}
      </section>

      <section className="white" id="questions">
        <h2>사람들이 AI에게 묻는 여덟 가지</h2>
        {data && <p className="lead">{weekLabel(data.week)}에 잰 답입니다. 질문을 누르면 AI마다 무엇을 말했는지 나옵니다.</p>}
        <ul className="asks">
          {QUESTIONS.map((q) => {
            const said = data?.said.filter((s) => s.slug === q.slug);
            return (
              <li key={q.slug}>
                <Link href={`/q/${q.slug}`} prefetch={false}>
                  {q.text}
                </Link>
                {said && (
                  <span>
                    답 {said.length}편, SPF를 적은 답 {said.filter((s) => s.spf).length}편, 양을 말한 답 {said.filter((s) => s.dose).length}편.{" "}
                    <a href={questionLink(q.slug)} target="_blank" rel="noreferrer">
                      GenRank.com 답 원문
                    </a>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="yellow" id="how">
        <h2>짠 크기를 SPF로 바꾸는 법</h2>
        <div className="how">
          <div>
            <p>
              SPF는 피부 1㎠에 2mg을 바르고 잰 값입니다. 한국 성인의 얼굴은 여성 {FACE_CM2.여성}㎠, 남성 {FACE_CM2.남성}㎠이니 한 번에 {fullGram("여성").toFixed(2)}~{fullGram("남성").toFixed(2)}g이 필요하고, 한국 피부과에서는 이 양을 500원 동전 크기({COIN_MM}mm)로 가르칩니다. 그래서 짠 크림의 넓이를 동전 넓이와 견줍니다.
            </p>
            <p>덜 발랐을 때 SPF가 얼마나 줄어드는지는 논문마다 달라서, 가장 낮게 본 값과 가장 높게 본 값을 함께 적습니다. 낮은 쪽은 50을 바른 비율만큼 거듭제곱한 값이고, 높은 쪽은 비율대로 줄인 값입니다. 이 논문들은 1㎠에 0.5mg까지만 쟀으므로, 지름 13mm보다 적게 짠 값은 그 선을 이어 그은 어림입니다.</p>
            <p>크림을 동전과 같은 두께로 짰다고 보고, 1ml를 1g으로 셉니다. 피부와 제품마다 실제 값은 다릅니다. 특정 제품의 품질을 판단하지 않으며 의료 조언이 아닙니다.</p>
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
        <h3>근거</h3>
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
      </section>
    </>
  );
}

function Quotes({ list }: { list: ReturnType<typeof countAll>["doses"] }) {
  return (
    <ul>
      {list.map((d) => (
        <li key={d.week + d.ai + d.slug}>
          <q>{d.quote}</q>
          <a href={questionLink(d.slug)} target="_blank" rel="noreferrer">
            {d.ai}, {weekLabel(d.week)}, {QUESTIONS.find((q) => q.slug === d.slug)?.short}
          </a>
        </li>
      ))}
    </ul>
  );
}
