import { tryWeek } from "@/lib/week";
import { creamImage } from "@/app/og";
export { size } from "@/app/og";
export const contentType = "image/png";
export const alt = "이 선크림을 지름 10mm만 짰을 때 남는 SPF";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const p = (await tryWeek()).data?.products.find((x) => x.slug === slug);
  return creamImage(p?.name ?? "선크림 1cm는 이마에서 끝납니다", 10, p?.spf ?? 50);
}
