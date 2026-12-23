// 배포 주소. Vercel에서는 자동으로 들어오고, 다른 곳에서는 SITE_URL로 정한다.
const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || "http://localhost:3000";
export const SITE = host.startsWith("http") ? host : `https://${host}`;

/** 틀린 내용을 알릴 곳(공개 저장소 주소). 비워 두면 링크를 숨긴다. */
export const REPO = process.env.REPO_URL?.replace(/\/$/, "");
