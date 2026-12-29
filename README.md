# 오백원어치

AI에게 선크림을 물으면 SPF 50+ 제품 이름이 나옵니다. 그 50은 얼굴에 500원 동전만큼 짰을 때의 값인데, 한국 환자 조사에서 절반(55.3%)은 1cm만 짠다고 답했습니다. 그러면 2~8입니다. 「오백원어치」는 휴대폰 화면에 **실물 크기로** 선크림을 짜 보고, 손바닥의 **진짜 크림을 500원 동전과 함께 찍어** 재는 웹입니다. 통에 적힌 SPF가 내가 짠 양의 SPF로 바뀝니다.

써 보기: https://ganpan-ilgi.vercel.app

| 1. 열면 바로 보이는 것 | 2. AI가 말한 만큼 짜 보면 | 3. 내가 평소만큼 짜면 | 4. 진짜 크림은 사진으로 | 5. 이어서 할 일 |
|---|---|---|---|---|
| ![통의 50+에 줄이 그어지고, 절반이 짜는 1cm의 SPF 2~8이 손바닥 위 크림과 함께 보임](docs/before.jpg) | ![이번 주 AI가 정량이라고 답한 50원 크기를 짜면 SPF 13~34](docs/ai-said.jpg) | ![내가 짠 9mm 크림과 500원 동전 고리, SPF 2~7](docs/squeezed.jpg) | ![동전과 크림에 두 원을 맞추면 크림 12mm, SPF 2~11](docs/photo.jpg) | ![9mm씩 9번이 500원어치라는 그림과 내 선크림](docs/plan.jpg) |

4번은 사진 없이 해 볼 수 있게 넣은 그림입니다. 진짜 사진은 이 기기에서만 쓰고 어디로도 보내지 않습니다.

## 찾은 사실

**SPF를 적은 AI 답 400편 가운데, 덜 바르면 그 SPF가 몇이 되는지 알려 준 답은 0편입니다.** 그 숫자가 바르는 양에 달렸다고 조금이라도 말한 답도 11편뿐입니다. 이 서비스는 빠진 그 숫자를 답 옆에 계산해 줍니다. 한국 환자 조사([Cho S 외, 2017](https://doi.org/10.5021/ad.2017.29.2.180))에서 절반(55.3%)이 고른 1cm라면 SPF 50은 어림해서 **2~8**입니다.

GenRank.com의 선크림 질문 8개에 AI 8곳이 열 주(2026-10-25 ~ 12-27) 동안 준 답 원문 575편을 셌습니다.

- **ChatGPT**는 답 80편 가운데 20편에서 ‘충분히 바르라’고 했고, 얼마가 충분한지 말한 답은 0편입니다.
- 얼굴에 바를 양을 크기나 무게로 말한 답은 575편 중 26편이고, 말한 크기가 아홉 가지입니다. 13편은 500원 동전인데 2편은 50원 동전입니다. 50원만큼이면 SPF 50은 13~34입니다.

11편의 문장은 첫 화면 아래 [AI 답](https://ganpan-ilgi.vercel.app/#ai)에서 GenRank.com 원문 링크와 함께 모두 볼 수 있습니다. 양을 물은 질문이 아니라 제품을 물은 질문의 답이고, 세는 규칙은 [docs/how.md](docs/how.md)에 있습니다.

## 실행 방법

Node.js 22.18 이상이 필요합니다. 의존성은 Next.js와 React뿐입니다.

```bash
npm install
cp .env.example .env.local   # GENRANK_API_KEY에 발급받은 키를 적는다
npm run dev                  # http://localhost:3000
npm test                     # 계산, 답 읽는 규칙, 호출 한도와 저장, 기종별 크기, 달력 파일 (네트워크를 쓰지 않음)
npm run build && npm start   # 배포용 빌드
```

키가 없어도 실행됩니다. 짜 보기와 통 재기는 그대로 되고 이번 주 제품 자리에는 안내가 나옵니다. 지어낸 예시 제품은 넣지 않습니다.

## 쓴 GenRank.com API

`src/lib/genrank.ts` 한 곳에서, 서버에서만 부릅니다. 키는 환경 변수에만 있고 브라우저로 내려가지 않습니다.

| 경로 | 화면에서 쓰는 곳 |
|---|---|
| `GET /runs?scope=national&weeks=4` | 숫자가 확정된(`completed`) 최근 두 측정 주 |
| `GET /questions/{slug}/results?language=ko&week=` | 선크림 질문 8개의 답 원문(`response_text`)과 제품(`entities`), 이번 주와 지난주. **튜브에 찍히는 이름·SPF·용량, 그 제품이 나온 답 수, 그중 바를 양을 말한 답 수, 지난주와의 차이**가 여기서 나옴 |

답은 일주일에 한 번 바뀌므로 한 주에 16번만 받아 저장하고, 측정 주가 바뀌었는지만 30분에 한 번 봅니다. 새 주가 확정되면 다시 받아 셉니다. 옮긴 값마다 측정 주와 GenRank.com 링크를 붙입니다. 제품은 순위가 아니라 가나다순입니다. 10주를 합친 집계는 같은 API로 받은 답을 센 값(`src/data/weeks.json`)에 새 주를 더한 것입니다.

## 화면과 코드

| 하는 일 | 화면 | 코드 |
|---|---|---|
| 내 통을 고르고 누르는 동안 짜기 | `/` 첫 화면 | `src/app/Squeeze.tsx`, `Cream.tsx` |
| 이번 주 AI 답이 500원보다 작은 동전을 정량이라고 했으면, 그만큼 짜서 SPF가 어떻게 되는지 보기 | `/` 첫 화면의 ‘AI가 말한 50원만큼’ | `src/app/page.tsx`의 `low`, `Squeeze.tsx`의 `auto` |
| 손바닥의 진짜 크림을 500원 동전과 함께 찍어 재기. 동전이 자가 되므로 화면 크기를 맞추지 않아도 됨 | `/` 첫 화면의 ‘사진으로 재기’ | `src/app/Photo.tsx` |
| 짠 뒤 이어서 할 일: 몇 번 짜야 하는지, 다 쓰는 날, 7일 아침 알림(.ics) | `/` 둘째 화면 | `src/app/Plan.tsx`, `src/app/suncream.ics/route.ts`, `src/lib/ics.ts` |
| 동전이나 카드를 대서 실물 크기 맞추기 | `/` 둘째 화면의 ‘동전이나 카드로 맞추기’ | `src/app/Scale.tsx`, `src/lib/screen.ts` |
| AI 답에서 빠진 것 | `/#ai` | `src/lib/read.ts`, `count.ts` |
| 쓰던 통으로 한 번에 바른 g 거꾸로 재기 | `/#tube` | `src/app/Bottle.tsx` |
| 제품마다 (이번 주 137개) | `/p/{제품}` | `src/app/p/[slug]/page.tsx` |
| 질문마다 (8개) | `/q/{질문}` | `src/app/q/[slug]/page.tsx` |
| 받은 크기와 견주기 | `/s/10` | `src/app/s/[mm]/page.tsx` |
| 양을 SPF로 바꾸기 | 전체 | `src/lib/dose.ts` ([세고 계산하는 법](docs/how.md)) |

통, 7일 기록, 화면 배율은 브라우저에만 저장합니다. 달력 파일을 받을 때만 통 이름과 날짜를 주소에 담아 보내고, 서버에 저장하지 않습니다.

## 주소마다 다른 제목, 설명, 공유 그림

| 주소 | 그 페이지의 제목 | 제목과 설명을 만드는 곳 | 공유 그림(1200×630) |
|---|---|---|---|
| [`/p/닥터지-그린-마일드-업-선-플러스`](https://ganpan-ilgi.vercel.app/p/%EB%8B%A5%ED%84%B0%EC%A7%80-%EA%B7%B8%EB%A6%B0-%EB%A7%88%EC%9D%BC%EB%93%9C-%EC%97%85-%EC%84%A0-%ED%94%8C%EB%9F%AC%EC%8A%A4) (제품 137개) | 닥터지 그린 마일드 업 선 플러스, 얼마나 짜야 SPF 50+일까 | `src/app/p/[slug]/page.tsx`의 `generateMetadata` | `src/app/p/[slug]/opengraph-image.tsx` |
| [`/q/sunscreens-ko`](https://ganpan-ilgi.vercel.app/q/sunscreens-ko) (질문 8개) | “가장 좋은 선크림은?” AI 답에 빠진 것 | `src/app/q/[slug]/page.tsx`의 `generateMetadata` | `src/app/q/[slug]/opengraph-image.tsx` |
| [`/s/10`](https://ganpan-ilgi.vercel.app/s/10) (보낸 크기) | 선크림을 지름 10mm 짰더니 SPF 2~8 | `src/app/s/[mm]/page.tsx`의 `generateMetadata` | `src/app/s/[mm]/opengraph-image.tsx` |

제품 페이지는 GenRank.com의 그 제품(`/ko-kr/e/…`), 질문 페이지는 그 질문(`/ko-kr/q/…`)으로 이어집니다. 내용은 서버에서 만든 첫 HTML에 있고 `/sitemap.xml`에 제품과 질문 주소가 모두 있습니다.

## 다시 열 때

- 이튿날 아침: 손바닥 위에 지난번 짠 크기가 놓여 있고, 짜면 “어제보다 3mm 큼”처럼 견줘 줍니다(`src/app/Squeeze.tsx`의 `Before`, `store.ts`).
- 7일 동안: 모든 화면 위의 동전 고리 7개가 아침마다 하나씩 찹니다. 알림은 달력 파일로 받습니다(`Mornings.tsx`, `Plan.tsx`, `src/lib/ics.ts`).
- 통을 기억해 두면: 정량을 발랐을 때 오늘 몇 % 남아야 하는지 먼저 나옵니다.
- 새 주가 나오면: 내 통이 나온 AI 답 수가 지난주와 어떻게 달라졌는지, 새로 나온 제품이 무엇인지 바뀝니다(`src/lib/week.ts`).

## 휴대폰

한 손에 든 휴대폰을 위해 만들었습니다. 첫 화면이 곧 튜브이고, 엄지가 닿는 아래쪽에 짜는 버튼이 있습니다.

390 × 664(주소창이 있는 아이폰 14)에서 첫 화면은 위에서 이 순서와 크기입니다.

| 위치 | 보이는 것 | 글자 | 색 |
|---|---|---|---|
| 0~52px | 이름과 7일 고리 | 17px | 짙은 노랑 `#f2c400` |
| 68~98px | “평소 얼굴에 바르는 만큼 짜 보세요” | 800, 26px | 튜브 노랑 `#ffd400`에 먹색 `#17140d` |
| 98~142px | 내 통 고르기 | 700, 16px | 밑줄만 |
| 142~220px | 줄 그은 50+와 남는 SPF 2~8 | 900, 78px | 먹색 |
| 219~456px | 튜브 주둥이, 손바닥, 실물 크기 크림과 500원 동전 고리 | 15px | 하늘 `#6fc5f0`, 크림 흰색 |
| 466~514px | SPF를 적은 AI 답 400편, 덜 짜면 몇인지는 0편 | 600, 16px | 흰 바탕 |
| 520~584px | 누르고 있으면 나오는 버튼 | 800, 20px | 먹색 바탕에 노란 글자 |
| 590~634px | 사진으로 재기, AI가 말한 50원만큼 | 700, 17px | 밑줄만 |

```css
/* src/app/phone.css에서. --mm은 이 화면에서 1mm인 픽셀 수 */
.squeeze { display: grid; grid-template-rows: auto auto minmax(calc(var(--mm) * 27 + 10px), 1fr) auto; min-height: calc(100svh - 84px); }
.num { font-size: clamp(62px, 20vw, 96px); font-weight: 900; letter-spacing: -0.06em; }
.ring { width: calc(var(--mm) * 26.5); height: calc(var(--mm) * 26.5); border: 2.5px dashed var(--ink); border-radius: 50%; }
.press { width: 100%; min-height: 64px; border-radius: 32px; font-size: 20px; touch-action: none; }
```

- 색은 물건에서: 노랑(#ffd400) 튜브, 하늘(#6fc5f0) 야외, 흰색 크림, 먹색(#17140d) 통에 찍힌 글자. 그라데이션, 그림자 카드, 아이콘은 없습니다.
- 글자는 Pretendard와 Inter. 본문 17px, 가장 작은 글자 13px(7일 기록의 날짜).
- 순서는 짜기 → 할 일 → 까닭(AI 답) → 쓰던 통 → 제품 → 계산법. 긴 목록은 접어 둡니다.
- 휴대폰 첫 화면의 배치는 `src/app/phone.css`, 700px과 900px부터의 배치는 `src/app/wide.css`(튜브가 누워 오른쪽 손바닥으로 짬), 함께 쓰는 것은 `globals.css`에 있습니다. 셋 다 첫 HTML의 `<style>`에 담겨 나갑니다.

| 화면 폭 × 높이 | SPF 숫자 아래 끝 | 짜는 버튼 아래 끝 | 동전 고리 지름 | 가로 넘침 |
|---|---|---|---|---|
| 320 × 568 (화면을 확대한 아이폰 SE) | 183px | 538px | 145px | 0 |
| 360 × 640 (갤럭시) | 212px | 556px | 140px | 0 |
| 375 × 553 (주소창이 있는 아이폰 SE) | 187px | 545px | 170px | 0 |
| 390 × 664 (주소창이 있는 아이폰 14) | 220px | 584px | 160px | 0 |
| 440 × 763 (주소창이 있는 아이폰 16 Pro Max) | 234px | 677px | 160px | 0 |

다섯 화면 모두 밀지 않고 통을 고르고 짤 수 있습니다. 누르는 곳은 높이 44px 이상(글 속 링크 제외), 짜는 버튼은 64px입니다. 대비는 노랑 12.8:1, 하늘 9.6:1, 흰색 18.4:1입니다. 그린 크림의 지름을 픽셀로 재서 적힌 mm와 1mm 안에서 맞는 것도 확인했습니다. 모두 Chromium의 휴대폰 화면 모드에서 잰 값입니다.

웹은 화면의 실제 크기를 알 수 없어 처음에는 기기 종류로 어림하고, 500원 동전이나 신용카드를 대면 정확히 맞습니다. 기종별 오차는 [docs/how.md](docs/how.md)에 있습니다.

| 내 통을 고르면 | 쓰던 통으로 재기 | AI 답에 빠진 숫자 | 받은 손바닥과 견주기 | 7일 동안 재기 |
|---|---|---|---|---|
| ![튜브에 고른 선크림 이름과 그 제품이 나온 GenRank.com 답 수](docs/picked.jpg) | ![남은 양으로 구한 한 번 양과 SPF](docs/tube.jpg) | ![SPF를 적은 AI 답 400편, 덜 바르면 몇이 되는지는 0편. 점 400개 가운데 양에 달렸다고 말한 노란 점 11개](docs/answers.jpg) | ![받은 10mm 고리 위에 내 크림](docs/sent.jpg) | ![날마다 짠 크기가 동전에 가까워지는 기록](docs/week.jpg) |

7일 기록의 닷새치 크기는 화면을 보여 주려고 넣은 예시 값입니다.

## 안 될 때

| 상황 | 화면 | 코드 |
|---|---|---|
| API가 답하지 않음, 한도 초과, 키 없음 | 이유를 한 문장으로 알리고 짜 보기, 통 재기, 열 주 집계는 그대로 동작 | `src/lib/week.ts`의 `tryWeek` |
| 새 답을 못 받음 | 저장해 둔 지난 답을 그 주 날짜와 함께 보여 줌 | `src/lib/genrank.ts`의 `get` |
| 느릴 때 | ‘이번 주 AI 답을 읽는 중입니다’ 화면. API를 1.5초씩 늦춰 보면 0.4초 안에 뜨고, 30초 늦추면 15초에 멈추고 이유를 알림 | `src/app/Reading.tsx` (`p`, `q`의 `loading.tsx`) |
| 이번 주 답이나 제품이 비어 있음 | ‘이 질문의 AI 답이 없습니다’, ‘제품 이름이 나오지 않았습니다’와 지난 답 | `src/app/page.tsx`, `src/app/q/[slug]/page.tsx` |
| 용량을 비우거나 잘못 적음 | ‘용량을 5~500ml로 적어 주세요’, 버튼은 눌리지 않음 | `src/app/Plan.tsx`, `src/app/Bottle.tsx` |
| 이번 주에 없는 제품, 잘못된 주소 | 이번 주 제품 목록으로 안내 | `src/app/not-found.tsx` |
| 그 밖의 오류 | 다시 시도 버튼 | `src/app/error.tsx` |
| 사진을 열 수 없음 | ‘이 사진을 열지 못했습니다. 다른 사진으로 해 보세요’ | `src/app/Photo.tsx` |
| 저장이 막힌 브라우저 | 저장만 빼고 모두 동작 | `src/app/store.ts` |

<img src="docs/api-down.jpg" width="260" alt="API가 멈췄을 때. 짜 보기는 그대로 있고 이유가 적혀 있음"> <img src="docs/loading.jpg" width="260" alt="API가 느릴 때. 읽는 중이라는 안내">

## 누가 언제 쓰나

- AI가 권한 SPF 50 선크림을 **사기 직전**인 사람: 비싼 제품을 고르는 것보다 얼마나 짜는지가 SPF를 더 크게 바꿉니다.
- **아침에 거울 앞에서** 바르는 사람: 손에 짜던 만큼 화면에 짜면 바로 압니다.
- **이튿날 아침에 다시 여는** 사람: 내 통과 어제 짠 크기가 먼저 나오고, 오늘 것이 몇 mm 커졌는지 알려 줍니다.

## 한계

- 사진으로 잴 때 두 원은 손으로 맞춥니다. 비스듬히 찍거나 동전과 크림의 높이가 다르면 틀립니다.
- 크림을 동전과 같은 두께로 짰다고 보고 넓이로 견줍니다. 얇게 펴 짰다면 실제 양은 더 적습니다.
- 덜 발랐을 때의 SPF는 사람과 제품마다 다릅니다. 두 논문의 범위이지 내 피부에서 잰 값이 아닙니다.
- 화면 크기를 맞추지 않으면 동전이 아이폰은 4%, 갤럭시는 8%까지 다르게 보일 수 있습니다. 설정에서 화면을 확대한 휴대폰은 더 다를 수 있습니다.
- 답에 SPF나 용량이 없는 제품은 50, 50ml로 놓고 세며 화면에 그렇게 적습니다.
- 특정 제품의 품질을 판단하지 않습니다. 의료 조언이 아닙니다.

## 만든 도구와 출처

- AI 답: GenRank.com API v2 (출처: GenRank.com)
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard), [Inter](https://github.com/rsms/inter) (SIL Open Font License 1.1)
- 손바닥 그림(`public/art/hand.webp`)은 FLUX.1-schnell(Apache 2.0)로 만들었고 특정한 사람이 아닙니다. 크림과 튜브는 코드로 그립니다.
- 코드와 화면은 AI 코딩 도구(Claude Code)로 작성했습니다.
