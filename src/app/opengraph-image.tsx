import { creamImage } from "./og";
export { size } from "./og";
export const contentType = "image/png";
export const alt = "선크림이 이마에만 하얗게 발린 얼굴. 1cm만 짜면 얼굴의 14%에서 끝나고, 다 펴 바르면 SPF 2~8";
const Image = () => creamImage("선크림 1cm는 이마에서 끝납니다");
export default Image;
