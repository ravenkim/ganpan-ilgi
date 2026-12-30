import { creamImage } from "@/app/og";
export { size } from "@/app/og";
export const contentType = "image/png";
export const alt = "AI는 선크림을 얼마나 바르라고 했나";
export default () => creamImage(alt);
