// GenRank.com이 매주 AI에게 묻는 선크림 질문 여덟 개 (카테고리 products-beauty-suncare)
export const QUESTIONS = [
  { slug: "sunscreens-ko", text: "가장 좋은 선크림은?", short: "가장 좋은" },
  { slug: "sunscreens-offer-value-money-ko", text: "가성비 좋은 선크림은?", short: "가성비" },
  { slug: "sunscreens-sensitive-skin-ko", text: "민감성 피부에 좋은 선크림은?", short: "민감성 피부" },
  { slug: "beauty-suncare-best-oily-skin", text: "지성 피부에 좋은 산뜻한 선크림 추천해 줘", short: "지성 피부" },
  { slug: "beauty-suncare-best-tone-up", text: "백탁 없이 자연스럽게 톤업되는 선크림 추천해 줘", short: "톤업" },
  { slug: "beauty-suncare-best-physical-chemical", text: "백탁 적은 무기자차 선크림 추천해 줘", short: "무기자차" },
  { slug: "beauty-suncare-best-waterproof", text: "물놀이할 때 바르기 좋은 워터프루프 선크림 추천해 줘", short: "물놀이" },
  { slug: "beauty-suncare-best-sun-stick", text: "야외활동할 때 덧바르기 좋은 선스틱 추천해 줘", short: "선스틱" },
];
export const questionLink = (slug: string) => `https://www.genrank.com/ko-kr/q/${slug}`;
export const productLink = (slug: string) => `https://www.genrank.com/ko-kr/e/${encodeURIComponent(slug)}`;
export const CATEGORY_LINK = "https://www.genrank.com/ko-kr/c/products-beauty-suncare";
