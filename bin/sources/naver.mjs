/** 네이버(계열 법인 포함) 채용 — recruit.navercorp.com 목록 JSON + 상세 HTML. */
import { fetchText, htmlToText, makePosting, parseCareer } from './common.mjs';

const LIST = 'https://recruit.navercorp.com/rcrt/loadJobList.do';
const PAGE = 10;
const MAX_PAGES = 40;

export const meta = { name: 'naver', label: '네이버', type: 'company', serverSearch: false };

export function toPosting(j, now) {
  return makePosting({
    source: 'naver',
    source_type: 'company',
    source_id: j.annoId,
    company: j.sysCompanyCdNm || 'NAVER',
    title: j.annoSubject,
    url: j.jobDetailLink || `https://recruit.navercorp.com/rcrt/view.do?annoId=${j.annoId}`,
    deadline_raw: j.endYmd,
    career: parseCareer(j.entTypeCdNm),
    employment_type: j.empTypeCdNm,
    posted_at: /^\d{8}$/.test(j.staYmd || '') ? `${j.staYmd.slice(0, 4)}-${j.staYmd.slice(4, 6)}-${j.staYmd.slice(6)}` : null,
    tags: [j.classCdNm, j.subJobCdNm, j.reqTypeCdNm],
  }, now);
}

async function listAll(keyword, opts) {
  const out = [];
  for (let i = 0; i < MAX_PAGES; i++) {
    const q = new URLSearchParams({
      annoId: '', sw: keyword || '', subJobCdArr: '', sysCompanyCdArr: '', empTypeCdArr: '',
      entTypeCdArr: '', workAreaCdArr: '', firstIndex: String(i * PAGE),
    });
    // 응답 Content-Type 이 text/html 이지만 본문은 JSON
    const json = JSON.parse(await fetchText(`${LIST}?${q}`, opts));
    const list = json.list || [];
    out.push(...list);
    if (list.length < PAGE || out.length >= (json.totalSize || 0)) break;
  }
  return out;
}

export async function search({ now = new Date(), fetchImpl, timeoutMs } = {}) {
  // 서버 검색어(sw)는 한글·영문 표기 차이로 누락이 커서 전량을 받아 호출측이 제목·태그로 거른다.
  const seen = new Map();
  for (const j of await listAll('', { fetchImpl, timeoutMs })) seen.set(j.annoId, j);
  return [...seen.values()].map((j) => toPosting(j, now));
}

export function ownsUrl(url) { return /recruit\.navercorp\.com\/rcrt\/view\.do\?.*annoId=\d+/.test(url); }

/** 상세 페이지에서 공고 본문만 잘라낸다 — 제목부터 지원 안내 직전까지. */
export function extractBody(html) {
  const text = htmlToText(html);
  const start = text.search(/모집\s*부서/);
  if (start < 0) return null;
  const tail = text.slice(start);
  const end = tail.search(/\n\s*(목록|이전 공고|다음 공고|Copyright)/);
  return (end > 0 ? tail.slice(0, end) : tail).trim();
}

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(/annoId=(\d+)/)?.[1];
  const html = await fetchText(`https://recruit.navercorp.com/rcrt/view.do?annoId=${id}`, opts);
  const title = htmlToText(html.match(/<h4[^>]*class="card_title"[^>]*>([\s\S]*?)<\/h4>/)?.[1]
    || html.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
  const body = extractBody(html);
  if (!body) return null;
  const period = body.match(/모집\s*기간\s*[\d.]+\s*~\s*(\d{4}\.\d{2}\.\d{2})/);
  return makePosting({
    source: 'naver', source_type: 'company', source_id: id,
    company: 'NAVER', title, url,
    deadline_raw: period?.[1],
    career: parseCareer(body.match(/모집\s*경력\s*(\S+)/)?.[1]),
    body,
  }, now);
}
