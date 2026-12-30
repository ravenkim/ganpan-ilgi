import Link from "next/link";
import { CATEGORY_LINK } from "@/lib/questions";
import { dayOf, nextWeek, tryWeek, weekLabel } from "@/lib/week";
import { Empty, Failed } from "@/app/Notice";
import { Products } from "@/app/Products";

export const revalidate = 3600;

export async function generateMetadata() {
  const { data } = await tryWeek(true);
  return {
    title: `AI가 권한 선크림 ${data ? `${data.products.length}개, ` : ""}며칠이면 비어야 하나`,
    description: "이번 주 AI 답에 나온 선크림을 가나다순으로 모았습니다. 얼굴에 정량을 바르면 한 통이 며칠 가는지, 지난주에 없던 제품은 무엇인지 봅니다.",
    alternates: { canonical: "/p" },
  };
}

export default async function ProductsPage() {
  const { data, why } = await tryWeek(true);
  const fresh = data?.products.filter((p) => p.fresh) ?? [], rest = data?.products.filter((p) => !p.fresh) ?? [];
  return (
    <section className="white ask">
      <h1>이번 주 AI가 권한 선크림{data && data.products.length > 0 && ` ${data.products.length}개`}</h1>
      {why !== undefined ? (
        <Failed why={why}>첫 화면의 짜 보기는 그대로 쓸 수 있습니다.</Failed>
      ) : !data.products.length ? (
        <Empty week={data.week} what="AI가 권한 선크림이">첫 화면의 짜 보기는 그대로 쓸 수 있습니다.</Empty>
      ) : (
        <>
          <p className="lead">
            {weekLabel(data.week)}에 잰 AI 답에 나온 제품이고, 순위가 아니라 가나다순입니다. 날수는 하루 한 번 얼굴에만 정량을 바를 때입니다. 다음 측정은 {dayOf(nextWeek(data.week))} 일요일입니다. 출처:{" "}
            <a href={CATEGORY_LINK} target="_blank" rel="noreferrer">
              GenRank.com 선케어
            </a>
          </p>
          {fresh.length > 0 && (
            <>
              <h2>지난주에는 없던 {fresh.length}개</h2>
              <Products list={fresh.map((p) => ({ ...p, fresh: false }))} />
              <h2>지난주에도 있던 {rest.length}개</h2>
            </>
          )}
          <Products list={rest} />
        </>
      )}
      <Link className="main" href="/" prefetch={false}>
        얼마나 짜는지 재 보기
      </Link>
    </section>
  );
}
