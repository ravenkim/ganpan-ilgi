import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readRegion, weekLabel } from "@/lib/answers";
import { clinicAt, namedFrom, pathOf } from "@/lib/clinics";
import { asVisitor } from "@/lib/genrank";
import { AS_OF, REGIONS, labelOf } from "@/lib/regions";
import { MODELS } from "@/app/models";
import { Reader } from "@/app/Reader";
import { Rules } from "@/app/Rules";

type Props = { params: Promise<{ region: string; clinic: string }> };
const find = async (params: Props["params"]) => {
  const p = await params;
  const region = REGIONS.find((r) => r.slug === p.region);
  const row = region && clinicAt(region, decodeURIComponent(p.clinic).normalize("NFC"));
  return row ? { region, row, base: namedFrom(region, row) } : notFound();
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { region, base } = await find(params);
  const title = `${base.name}(${base.record!.place}), 전화하기 전에 간판 읽기`;
  const doctors = base.record!.specialists ? `피부과 전문의 ${base.record!.specialists}명이 신고돼 있습니다` : "피부과 전문의는 신고 자료에 없습니다";
  const description = `${AS_OF} 자료에 ${doctors}. 이름으로 알 수 있는 것과 전화해서 물어볼 말을 정합니다.`;
  return { title, description, alternates: { canonical: pathOf(region, base.key) }, openGraph: { title, description } };
}

export default async function ClinicPage({ params }: Props) {
  const { region, base } = await find(params);
  const label = labelOf(region);
  const from = await headers();
  const who = from.get("x-real-ip") ?? from.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  // AI 답을 못 받아도 신고 자료와 물어볼 말은 그대로 보여 준다
  const read = await asVisitor(who, () => readRegion(region)).catch(() => null);
  const one = read?.names.find((n) => n.key === base.key) ?? { ...base, path: pathOf(region, base.key) };
  const town = read ? { slug: region.slug, label, week: read.week, weekText: weekLabel(read.week), link: read.link } : undefined;

  return (
    <>
      <Reader key={base.key} names={[one]} only town={town} asOf={AS_OF} models={MODELS} />
      <section className="field night near">
        <h2>{read ? `이번 주 ${label}에서 AI가 부른 이름은 ${read.names.length}개` : `${label}에서 AI가 부른 이름`}</h2>
        <p className="side">
          {base.record!.place}에 있는 곳입니다. 같은 동네에서 AI가 부른 다른 이름도 간판으로 읽을 수 있습니다.
        </p>
        <Link className="btn sun" href={`/${region.slug}`}>
          {label} 간판 모두 보기
        </Link>
      </section>
      <Rules />
    </>
  );
}
