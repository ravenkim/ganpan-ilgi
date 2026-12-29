import { QUESTIONS } from "@/lib/questions";
import { creamImage } from "@/app/og";
export { size } from "@/app/og";
export const contentType = "image/png";
export const alt = "AI에게 물은 선크림 질문과, 지름 10mm만 짰을 때 남는 SPF";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return creamImage(QUESTIONS.find((q) => q.slug === slug)?.text ?? "얼굴에 바를 만큼 선크림 짜 보세요");
}
