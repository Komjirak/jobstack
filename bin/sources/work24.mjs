/**
 * 고용24(구 워크넷) 채용정보 통합검색 — 고용24 자체 공고에 더해 원티드·사람인·잡코리아·
 * 인크루트 등 제휴 포털 공고를 마감일과 함께 한 번에 보여주는 공공 집계 채널.
 * 로그인·키 없이 조회되는 검색 결과 페이지(HTML)를 파싱한다.
 *
 * 검색은 공고 전문(全文) AND 매칭이라 결과가 넓다 — 호출측(collect-jobs)이 제목 기준으로
 * 한 번 더 거른다.
 */
import { decodeEntities, fetchText, htmlToText, makePosting, parseCareer } from './common.mjs';

const BASE = 'https://www.work24.go.kr';
const SEARCH = `${BASE}/wk/a/b/1200/retriveDtlEmpSrchList.do`;
const MAX_PAGES = 3;

export const meta = { name: 'work24', label: '고용24', type: 'aggregator', serverSearch: true };

const clean = (s) => decodeEntities(String(s ?? '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** 검색 결과 HTML → 원시 행 배열 (순수 함수). */
export function parseRows(html) {
  const rows = String(html).split(/<tr id="list\d+">/).slice(1);
  const out = [];
  for (const chunk of rows) {
    const row = chunk.split('</tr>')[0].replace(/<script[\s\S]*?<\/script>/g, '');
    const link = row.match(/href="(\/wk\/a\/b\/1500\/empDetailAuthView\.do\?wantedAuthNo=([A-Za-z0-9]+)&(?:amp;)?infoTypeCd=([A-Z]+)&(?:amp;)?infoTypeGroup=(\w+))"/);
    if (!link) continue;
    // 체크박스 value = "공고번호|유형|회사명|제목" — 제목이 잘리지 않는 유일한 위치
    const cb = row.match(/id="chkboxWantedAuthNo\d+"\s+value="([^"]*)"/);
    const parts = cb ? decodeEntities(cb[1]).split('|') : [];
    const company = parts[2] || clean(row.match(/class="cp_name[^>]*>([\s\S]*?)<\/a>/)?.[1]);
    const title = parts.slice(3).join('|') || clean(row.match(/data-emp-detail[^>]*>([\s\S]*?)<\/a>/)?.[1]);
    if (!company || !title) continue;
    const member = [...(row.match(/<li class="member">([\s\S]*?)<\/li>/)?.[1] || '').matchAll(/<span class="item sm">([\s\S]*?)<\/span>/g)].map((m) => clean(m[1]));
    out.push({
      id: link[2],
      infoTypeCd: link[3],
      path: decodeEntities(link[1]),
      company,
      title,
      via: row.match(/alt="정보제공처\s*([^"]+)"/)?.[1]?.trim() || null,
      pay: clean(row.match(/<li class="dollar">([\s\S]*?)<\/li>/)?.[1]),
      career: member[0] || '',
      education: member[1] || '',
      location: clean(row.match(/<li class="site">([\s\S]*?)<\/li>/)?.[1]),
      deadline: clean(row.match(/마감일\s*:\s*([^<]*)/)?.[1]),
      posted: clean(row.match(/등록일\s*:\s*([^<]*)/)?.[1]),
      labels: [...row.matchAll(/class="tbl_label[^"]*">([^<]+)</g)].map((m) => m[1].trim()),
    });
  }
  return out;
}

export function toPosting(r, now) {
  return makePosting({
    source: 'work24',
    source_type: 'aggregator',
    source_id: `${r.infoTypeCd}-${r.id}`,
    via: r.via,
    company: r.company,
    title: r.title,
    url: `${BASE}${r.path}`,
    // 마감일이 비어 있으면 "채용시까지"
    ...(r.deadline ? { deadline_raw: r.deadline } : { deadline: null, deadline_type: 'until_filled' }),
    career: parseCareer(r.career),
    location: r.location || null,
    posted_at: /^\d{4}-\d{2}-\d{2}$/.test(r.posted) ? r.posted : null,
    tags: [...r.labels, r.education, r.pay].filter(Boolean),
  }, now);
}

export async function search({ keywords = [], limit = 20, now = new Date(), ...opts } = {}) {
  const seen = new Map();
  const perPage = 50;
  for (const kw of keywords.length ? keywords : ['']) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      const q = new URLSearchParams({
        keyword: kw, srcKeyword: kw, resultCnt: String(perPage), pageIndex: String(page),
        sortField: 'DATE', sortOrderBy: 'DESC',
      });
      const rows = parseRows(await fetchText(`${SEARCH}?${q}`, { timeoutMs: 30000, ...opts }));
      for (const r of rows) seen.set(`${r.infoTypeCd}-${r.id}`, r);
      if (rows.length < perPage || seen.size >= limit * 5) break;
    }
  }
  return [...seen.values()].map((r) => toPosting(r, now));
}

export function ownsUrl(url) { return /work24\.go\.kr\/.*empDetailAuthView\.do/.test(url); }

/** 상세 페이지 HTML → { company, title, body } (순수 함수). 메뉴·팝업 영역을 잘라낸다. */
export function parseDetail(html) {
  const company = clean(html.match(/class="corp_info"[^>]*>([\s\S]*?)<\/(?:p|div|strong|span)>/)?.[1]);
  const title = clean(html.match(/<(\w+)[^>]*class="title"[^>]*>([\s\S]*?)<\/\1>/)?.[2]);
  const text = htmlToText(html);
  const start = text.lastIndexOf('채용정보 상세');
  let body = start >= 0 ? text.slice(start) : text;
  const from = body.search(/\n(지원자격|모집요강)\n/);
  if (from > 0) body = body.slice(from);
  const end = body.search(/\n(채용 담당자|거짓구인광고 신고|빅데이터 추천 정보)\n/);
  if (end > 0) body = body.slice(0, end);
  return { company, title, body: body.trim() };
}

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const html = await fetchText(url, { timeoutMs: 30000, ...opts });
  const m = url.match(/wantedAuthNo=([A-Za-z0-9]+)&infoTypeCd=([A-Z]+)/);
  const { company, title, body } = parseDetail(html);
  if (body.length < 200) return null;
  // 제휴 포털 공고 중 일부는 조건표만 있고 직무내용·자격요건이 없다 — 본문 없음으로 돌려준다
  const hasJd = /직무내용|자격\s*요건|지원\s*자격|우대\s*사항|주요\s*업무|담당\s*업무/.test(body) && body.length >= 1200;
  return makePosting({
    source: 'work24', source_type: 'aggregator', source_id: m ? `${m[2]}-${m[1]}` : url,
    company, title, url,
    deadline_raw: body.match(/~\s*\n?\s*(\d{4}\.\d{2}\.\d{2})/)?.[1] || body.match(/마감일\s*:?\s*(\d{4}-\d{2}-\d{2})/)?.[1],
    career: parseCareer(body.match(/경력\n+(?:-\n+)?([^\n]+)/)?.[1]),
    location: body.match(/(?:근무 예정지|지역)\n+(?:-\n+)?([^\n]+)/)?.[1] || null,
    body: hasJd ? body : null,
  }, now);
}
