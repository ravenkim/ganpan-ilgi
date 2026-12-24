import { notFound } from "next/navigation";
import { REGIONS, labelOf } from "@/lib/regions";
import { signImage, size } from "../og";

export { size };
export const contentType = "image/png";
export const alt = "동네 이름이 적힌 초록 간판";

export default async function Image({ params }: { params: Promise<{ region: string }> }) {
  const { region } = await params;
  const r = REGIONS.find((r) => r.slug === region) ?? notFound();
  return signImage(`${labelOf(r)} 피부과`, "named", "AI가 부른 이름, 전화하기 전에 간판 읽기");
}
