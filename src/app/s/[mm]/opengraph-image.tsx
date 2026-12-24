import { creamImage } from "@/app/og";
export { size } from "@/app/og";
export const contentType = "image/png";
export const alt = "받은 손바닥: 짠 크림의 크기와 남는 SPF";

export default async function Image({ params }: { params: Promise<{ mm: string }> }) {
  const mm = Math.min(34, Math.max(2, Number((await params).mm) || 10));
  return creamImage(`지름 ${mm}mm 짰습니다. 나는 얼마나 짤까요?`, mm);
}
