/** 채용 소스 레지스트리 — 새 채널은 어댑터 파일을 추가하고 여기에 등록한다. */
import * as kakao from './kakao.mjs';
import * as naver from './naver.mjs';
import * as line from './line.mjs';
import * as woowahan from './woowahan.mjs';
import * as greenhouse from './greenhouse.mjs';
import * as toss from './toss.mjs';
import * as work24 from './work24.mjs';
import { wanted, saramin, jobkorea, jumpit } from './legacy.mjs';

export const SOURCES = {
  // 집계·포털
  work24, wanted, saramin, jobkorea, jumpit,
  // 기업 채용페이지
  naver, kakao, line, woowahan, toss, greenhouse,
};

export const GROUPS = {
  all: Object.keys(SOURCES),
  portals: ['work24', 'wanted', 'saramin', 'jobkorea', 'jumpit'],
  companies: ['naver', 'kakao', 'line', 'woowahan', 'toss', 'greenhouse'],
  // 브라우저(Playwright) 없이 동작하는 채널
  light: ['work24', 'naver', 'kakao', 'line', 'woowahan', 'toss', 'greenhouse'],
};

/** "all" | "companies,work24" | "kakao,naver" → 소스 이름 배열. 모르는 이름은 unknown 으로 돌려준다. */
export function resolveSources(spec = 'all') {
  const names = [];
  const unknown = [];
  for (const token of String(spec).split(',').map((s) => s.trim()).filter(Boolean)) {
    if (GROUPS[token]) names.push(...GROUPS[token]);
    else if (SOURCES[token]) names.push(token);
    else unknown.push(token);
  }
  return { names: [...new Set(names)], unknown };
}

export function sourceForUrl(url) {
  return Object.entries(SOURCES).find(([, s]) => s.ownsUrl?.(url)) || null;
}
