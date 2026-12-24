// 화면과 README에 적는 근거. 수치는 모두 원문이나 초록에서 직접 읽었다.
export const SOURCES = [
  { id: "test", what: "SPF는 피부 1㎠에 2mg을 바르고 잰 값", by: "식품의약품안전처, 자외선차단제 올바른 사용법, 2026-06-05", url: "https://www.korea.kr/news/healthView.do?newsId=148965990" },
  { id: "face", what: "성인 얼굴 면적 여성 371㎠, 남성 419㎠ (어린이까지 691명을 잰 조사)", by: "식품의약품안전청, 2010-03-25", url: "https://www.korea.kr/news/policyNewsView.do?newsId=148691445" },
  { id: "korea", what: "한국 피부과에서는 500원 동전 크기를 가르치지만, 환자의 55.3%는 지름 1cm만 바른다고 답함", by: "Cho S 외, Annals of Dermatology 29(2):180, 2017", url: "https://doi.org/10.5021/ad.2017.29.2.180" },
  { id: "low", what: "덜 바르면 SPF가 지수로 줄어듦 (한국인 15명의 피부, 1㎠에 0.5~2mg)", by: "Kim SM 외, J Am Acad Dermatol 62(2):218, 2010", url: "https://doi.org/10.1016/j.jaad.2009.06.047" },
  { id: "low2", what: "1㎠에 1mg이면 SPF가 제곱근, 0.5mg이면 네제곱근이 됨", by: "Faurschou A, Wulf HC, Br J Dermatol 156(4):716, 2007", url: "https://doi.org/10.1111/j.1365-2133.2006.07684.x" },
  { id: "high", what: "덜 바르면 SPF가 직선으로 줄어듦 (SPF 70을 0.5mg 바르면 19)", by: "Ou-Yang H 외, J Am Acad Dermatol 67(6):1220, 2012", url: "https://doi.org/10.1016/j.jaad.2012.02.029" },
  { id: "stick", what: "선스틱은 보통 1㎠에 0.35mg만 발림 (52명)", by: "Novick R 외, Photodermatol Photoimmunol Photomed 31(4):212, 2015", url: "https://doi.org/10.1111/phpp.12171" },
];
export const STICK_PART = 0.35 / 2; // 선스틱을 평소대로 바를 때의 양이 시험 조건의 몇 배인지
