/** 카카오(공동체 포함) 채용 — careers.kakao.com 공개 목록 API. 본문 포함. */
import { fetchJson, htmlToText, makePosting, parseCareer } from './common.mjs';

const API = 'https://careers.kakao.com/public/api/job-list';
const MAX_PAGES = 10;

export const meta = { name: 'kakao', label: '카카오', type: 'company', serverSearch: false };

export function toPosting(j, now) {
  const body = [
    j.introduction && `[조직 소개]\n${htmlToText(j.introduction)}`,
    j.workContentDesc && `[주요 업무]\n${htmlToText(j.workContentDesc)}`,
    j.qualification && `[자격 요건·우대]\n${htmlToText(j.qualification)}`,
    j.jobOfferProcessDesc && `[전형 절차]\n${htmlToText(j.jobOfferProcessDesc)}`,
  ].filter(Boolean).join('\n\n');
  return makePosting({
    source: 'kakao',
    source_type: 'company',
    source_id: j.realId,
    company: j.companyName || '카카오',
    title: j.jobOfferTitle,
    url: `https://careers.kakao.com/jobs/${j.realId}`,
    // endDate 가 없으면 "영입 종료 시" 마감
    ...(j.endDate ? { deadline_raw: String(j.endDate).slice(0, 10) } : { deadline: null, deadline_type: 'until_filled' }),
    career: parseCareer(j.jobOfferTitle),
    location: j.locationName,
    employment_type: j.employeeTypeName,
    posted_at: j.regDate ? String(j.regDate).slice(0, 10) : null,
    tags: [j.jobPartName, ...(j.skillSetList || []).map((s) => s.skillSetName)],
    body,
  }, now);
}

async function listAll(keyword, opts) {
  const out = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const q = new URLSearchParams({ part: '', company: 'ALL', keyword: keyword || '', page: String(page) });
    const json = await fetchJson(`${API}?${q}`, opts);
    for (const j of json.jobList || []) if (!j.closeFlag) out.push(j);
    if (page >= (json.totalPage || 1)) break;
  }
  return out;
}

export async function search({ now = new Date(), fetchImpl, timeoutMs } = {}) {
  // 서버 검색은 고정 노출 공고를 검색어와 무관하게 섞어 주므로 전량을 받아 호출측이 거른다.
  return (await listAll('', { fetchImpl, timeoutMs })).map((j) => toPosting(j, now));
}

// 공고 ID 접두사는 P-(카카오) 외에 S- 등 공동체별로 다르다
const ID_RE = /careers\.kakao\.com\/jobs\/([A-Z]+-\d+)/;
export function ownsUrl(url) { return ID_RE.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(ID_RE)?.[1];
  const hit = (await listAll('', opts)).find((j) => j.realId === id);
  return hit ? toPosting(hit, now) : null;
}
