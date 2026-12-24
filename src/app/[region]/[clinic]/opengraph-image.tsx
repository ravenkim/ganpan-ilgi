import { notFound } from "next/navigation";
import { clinicAt, namedFrom } from "@/lib/clinics";
import { REGIONS } from "@/lib/regions";
import { signImage, size } from "@/app/og";

export { size };
export const contentType = "image/png";
export const alt = "병의원 이름이 적힌 간판";

export default async function Image({ params }: { params: Promise<{ region: string; clinic: string }> }) {
  const p = await params;
  const region = REGIONS.find((r) => r.slug === p.region);
  const row = region && clinicAt(region, decodeURIComponent(p.clinic).normalize("NFC"));
  if (!row) notFound();
  const one = namedFrom(region!, row);
  return signImage(one.name, one.sign, `${one.record!.place} · 전화하기 전에 간판 읽기`);
}
