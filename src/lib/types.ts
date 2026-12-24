// GenRank.com API v2 응답 가운데 이 앱이 읽는 필드만 적었다.
// 필드 이름은 공식 문서(https://www.genrank.com/api/v2/docs.md)를 따른다.

export type RunsResponse = {
  runs: { week_start: string; status: "running" | "completed" | "failed" }[]; // week_start는 일요일(KST)
};

export type AiAnswer = {
  model_id: string;
  response_text: string | null; // AI 답 원문
  entities: { slug: string; name: string }[]; // 답에 나온 제품
};

export type QuestionResultsResponse = {
  question: { slug: string; text: string };
  week_start: string;
  responses: AiAnswer[];
};
