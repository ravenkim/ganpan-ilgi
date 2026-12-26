// 1mm가 화면에서 CSS 몇 픽셀인지의 처음 값. 웹은 실제 ppi를 알 수 없어 기기 종류로 어림하고, 정확한 값은 화면에서 동전이나 카드를 대서 맞춘다.
export type Screen = { ua: string; width: number; dpr: number; coarse: boolean };

export function pxPerMm({ ua, width, dpr, coarse }: Screen) {
  if (!coarse) return 96 / 25.4; // PC는 CSS가 정한 1인치 96픽셀
  if (/iPhone/.test(ua)) {
    if (width <= 320) return width / (dpr > 2 ? 65 : 58.4); // 설정에서 화면을 확대한 아이폰
    if (dpr < 3) return 326 / 2 / 25.4; // SE, 8, XR, 11
    return width === 375 ? 6.25 : 460 / 3 / 25.4; // 375는 mini(476ppi)와 X·11 Pro(458ppi)의 가운데
  }
  if (/iPad|Macintosh/.test(ua)) return 264 / 2 / 25.4;
  return width / (width < 600 ? 68 : 150); // 안드로이드 휴대폰의 폭은 64~73mm
}
