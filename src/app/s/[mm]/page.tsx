import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { partOf, spfAt, spfText } from "@/lib/dose";
import { Squeeze } from "@/app/Squeeze";

type Props = { params: Promise<{ mm: string }> };
export const generateStaticParams = () => [];

async function read(params: Props["params"]) {
  const { mm } = await params;
  const n = Number(mm);
  if (!/^\d{1,2}$/.test(mm) || n < 2 || n > 34) notFound();
  return { mm: n, spf: spfText(spfAt(50, partOf(n))) };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { mm, spf } = await read(params);
  return { title: `선크림을 지름 ${mm}mm 짰더니 SPF ${spf}`, description: "SPF 50+ 선크림을 얼굴에 이만큼 바르는 손바닥이 왔습니다. 내 것도 화면에 실물 크기로 짜서 견줘 보세요.", robots: { index: false } };
}

export default async function SentPage({ params }: Props) {
  const { mm, spf } = await read(params);
  return <Squeeze title={`받은 양은 ${mm}mm, SPF\u00a0${spf}. 나는 얼마나 짤까요`} received={mm} />;
}
