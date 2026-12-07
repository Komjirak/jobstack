/** 카카오(공동체 포함) 채용 — careers.kakao.com 공개 목록 API. 본문 포함. */
import { fetchJson, htmlToText, makePosting, parseCareer } from './common.mjs';

const API = 'https://careers.kakao.com/public/api/job-list';
const MAX_PAGES = 10;

export const meta = { name: 'kakao', label: '카카오', type: 'company', serverSearch: true };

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

export async function search({ keywords = [], now = new Date(), ...opts } = {}) {
  // 서버 검색은 키워드 1개 단위 — 키워드별로 조회해 합친다(중복은 realId 로 제거).
  const seen = new Map();
  for (const kw of keywords.length ? keywords : ['']) {
    for (const j of await listAll(kw, opts)) seen.set(j.realId, j);
  }
  return [...seen.values()].map((j) => toPosting(j, now));
}

export function ownsUrl(url) { return /careers\.kakao\.com\/jobs\/P-\d+/.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(/P-\d+/)?.[0];
  const hit = (await listAll('', opts)).find((j) => j.realId === id);
  return hit ? toPosting(hit, now) : null;
}
