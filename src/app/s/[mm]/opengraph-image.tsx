import { creamImage } from "@/app/og";
export { size } from "@/app/og";
export const contentType = "image/png";
export const alt = "받은 양만큼만 선크림이 발린 얼굴과 남는 SPF";

export default async function Image({ params }: { params: Promise<{ mm: string }> }) {
  const mm = Math.min(34, Math.max(2, Number((await params).mm) || 10));
  return creamImage(`지름 ${mm}mm 짰습니다. 나는 얼마나 짤까요?`, mm);
}
