# 화면 배치와 코드

README에서 줄인 자세한 내용입니다.

## 휴대폰 첫 화면

390 × 664(주소창이 있는 아이폰 14)에서 첫 화면은 위에서 이 순서와 크기입니다.

| 위치 | 보이는 것 | 글자 | 색 |
|---|---|---|---|
| 0~52px | 이름과 7일 고리 | 17px | 짙은 노랑 `#f2c400` |
| 62~92px | “선크림 1cm는 이마에서 끝납니다” | 800, 26px | 튜브 노랑 `#ffd400`에 먹색 `#17140d` |
| 92~136px | 내 통 고르기 | 700, 16px | 밑줄만 |
| 136~202px | 줄 그은 50+와 남는 SPF 2~8 | 900, 58px | 먹색 |
| 202~434px | 짠 만큼만 하얗게 발린 얼굴, 크림이 끝난 높이의 점선과 이름표. 누르면 튜브 주둥이와 손바닥, 실물 크기 크림과 500원 동전 고리 | 14px, 17px | 하늘 `#6fc5f0`, 크림 흰색 |
| 444~492px | SPF를 적은 AI 답 400편, 덜 짜면 몇인지는 0편 | 600, 16px | 흰 바탕 |
| 498~562px | 누르고 있으면 나오는 버튼 | 800, 20px | 먹색 바탕에 노란 글자 |
| 568~612px | 사진으로 재기, AI 말대로 바르기 | 700, 17px | 밑줄만 |
| 616~664px | AI 답, 쓰던 통, 제품, 질문, 계산법으로 바로 가기 | 700, 15px | 하늘 |

```css
/* src/app/phone.css에서. --mm은 이 화면에서 1mm인 픽셀 수 */
.squeeze { display: grid; grid-template-rows: auto auto minmax(calc(var(--mm) * 27 + 10px), 1fr) auto; min-height: calc(100svh - 100px); }
.num { font-size: clamp(62px, 20vw, 96px); font-weight: 900; letter-spacing: -0.06em; }
.ring { width: calc(var(--mm) * 26.5); height: calc(var(--mm) * 26.5); border: 2.5px dashed var(--ink); border-radius: 50%; }
.press { width: 100%; min-height: 64px; border-radius: 32px; font-size: 20px; touch-action: none; }
```

- 휴대폰 첫 화면의 배치는 `src/app/phone.css`, 700px과 900px부터, 그리고 가로로 돌린 휴대폰의 배치는 `src/app/wide.css`(왼쪽에 숫자와 버튼, 오른쪽에 얼굴과 손바닥), 함께 쓰는 것은 `globals.css`에 있습니다. 셋 다 첫 HTML의 `<style>`에 담겨 나갑니다.

글꼴은 `public/fonts/fonts.css`가 네 벌로 나눠 부릅니다: 영어와 숫자(27KB), 화면에 쓰는 한글 1,200여 자(154KB), 흔한 한글의 나머지(184KB), 드문 한글(983KB). 뒤의 둘은 그 글자가 나올 때만 받습니다. 나누기 전에는 처음에 2.4MB를 받았습니다.

다섯 화면 모두 밀지 않고 통을 고르고 짤 수 있습니다. 누르는 곳은 높이 44px 이상(글 속 링크 제외), 짜는 버튼은 64px입니다. 대비는 노랑 12.8:1, 하늘 9.6:1, 흰색 18.4:1입니다. 그린 크림의 지름을 픽셀로 재서 적힌 mm와 1mm 안에서 맞는 것도 확인했습니다. 모두 Chromium의 휴대폰 화면 모드에서 잰 값입니다.

## 화면과 코드

| 하는 일 | 화면 | 코드 |
|---|---|---|
| 내 통을 고르고 누르는 동안 짜기 | `/` 첫 화면 | `src/app/Squeeze.tsx`, `Cream.tsx` |
| 짠 만큼만 얼굴에 바르기: 손가락으로 문지르거나 저절로, 같은 양을 얇게 펴기, 동전만큼 채우기, 앞 카메라로 내 얼굴에 | `/` 첫 화면 | `src/app/Face.tsx`, 넓이 계산은 `src/lib/face.ts` |
| AI 8곳이 말한 만큼만 얼굴에 발라 보기. 얼마인지 말한 적 없는 AI는 맨얼굴 | `/` 첫 화면의 ‘AI 말대로 바르기’, `#faces`의 여덟 얼굴 | `src/lib/count.ts`의 `last`, `Squeeze.tsx`의 `listen`, `Faces.tsx` |
| 손바닥의 진짜 크림을 500원이나 100원 동전과 함께 찍어 재기. 동전이 자가 되므로 화면 크기를 맞추지 않아도 됨 | `/` 첫 화면의 ‘사진으로 재기’ | `src/app/Photo.tsx` |
| 짠 뒤 이어서 할 일: 몇 번 짜야 하는지, 다 쓰는 날, 7일 아침 알림(.ics) | `/` 둘째 화면 | `src/app/Plan.tsx`, `src/app/suncream.ics/route.ts`, `src/lib/ics.ts` |
| 동전이나 카드를 대서 실물 크기 맞추기 | `/` 둘째 화면의 ‘동전이나 카드로 맞추기’ | `src/app/Scale.tsx`, `src/lib/screen.ts` |
| AI 답에서 빠진 것을 골라내 보기 | `/#ai` | `src/app/Dots.tsx`, `src/lib/read.ts`, `count.ts` |
| 쓰던 통으로 한 번에 바른 g 거꾸로 재기 | `/#tube` | `src/app/Bottle.tsx` |
| 이번 주 AI가 권한 제품 모두, 지난주에 없던 것 먼저 | `/p` | `src/app/p/page.tsx`, `Products.tsx`, 이름으로 찾기는 `Find.tsx` |
| 제품마다 (이번 주 149개) | `/p/{제품}` | `src/app/p/[slug]/page.tsx` |
| 바를 양을 말한 AI 문장 모두 | `/ai` | `src/app/ai/page.tsx`, `Quotes.tsx` |
| 질문마다 (8개) | `/q/{질문}` | `src/app/q/[slug]/page.tsx` |
| 내 양을 보내고, 받은 사람은 그 크기 위에 자기 것을 짜서 답장하기 | `/s/10` | `src/app/s/[mm]/page.tsx` |
| 양을 SPF로 바꾸기 | 전체 | `src/lib/dose.ts` ([세고 계산하는 법](docs/how.md)) |

통, 7일 기록, 화면 배율은 브라우저에만 저장하고, ‘이 기기의 기록 지우기’로 통과 기록을 지웁니다. 달력 파일을 받을 때만 통 이름과 날짜를 주소에 담아 보내고, 서버에 저장하지 않습니다.
