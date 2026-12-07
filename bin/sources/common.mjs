/**
 * 채용 소스 어댑터 공통 모듈 — 표준 공고 스키마(docs/posting-schema.md) 정규화,
 * 마감일 파싱, 키워드 매칭, 중복 제거.
 *
 * 순수 함수 위주라 test/test-sources.mjs 에서 네트워크 없이 회귀 검증한다.
 * 네트워크 함수(fetchJson/fetchText)는 fetchImpl 주입이 가능하다.
 */

export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** KST 기준 YYYY-MM-DD. */
export function kstDateStr(now = new Date()) {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** "YYYY-MM-DD"가 실제 달력 날짜면 그 문자열, 아니면 null. */
export function validIsoDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ''));
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? m[0] : null;
}

function addDays(isoDate, n) {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/** UTC 타임스탬프(ISO) → KST 날짜. 파싱 실패 시 null. */
export function isoToKstDate(ts) {
  if (!ts) return null;
  const t = Date.parse(ts);
  return Number.isNaN(t) ? null : kstDateStr(new Date(t));
}

/**
 * 플랫폼마다 제각각인 마감 표기를 { deadline, deadline_type } 로 통일한다.
 *   deadline_type: date | always(상시채용) | until_filled(채용시 마감) | unknown
 * 지원 표기: YYYY-MM-DD, YYYY.MM.DD, YYYYMMDD, "MM/DD(요일) 마감", "N일 후 마감", "D-N",
 *           "오늘 마감!", "D-day", "상시채용", "채용시마감", "채용시까지".
 * 연도가 2099 이상이면 사실상 무기한이므로 until_filled 로 본다.
 */
export function parseDeadline(raw, now = new Date()) {
  const today = kstDateStr(now);
  const s = String(raw ?? '').trim();
  if (!s) return { deadline: null, deadline_type: 'unknown' };

  const full = s.match(/(\d{4})[-.\/]?(\d{2})[-.\/]?(\d{2})/);
  if (full) {
    if (+full[1] >= 2099) return { deadline: null, deadline_type: 'until_filled' };
    const iso = validIsoDate(`${full[1]}-${full[2]}-${full[3]}`);
    if (iso) return { deadline: iso, deadline_type: 'date' };
  }
  if (/상시/.test(s)) return { deadline: null, deadline_type: 'always' };
  if (/채용\s*시/.test(s)) return { deadline: null, deadline_type: 'until_filled' };
  if (/오늘\s*마감|D-?day/i.test(s)) return { deadline: today, deadline_type: 'date' };

  const dn = s.match(/D-(\d+)/) || s.match(/(\d+)\s*일\s*후/);
  if (dn) return { deadline: addDays(today, +dn[1]), deadline_type: 'date' };

  const md = s.match(/(\d{1,2})\/(\d{1,2})/);
  if (md) {
    // 연도 없는 MM/DD — 올해로 보고, 이미 지난 날짜면 내년으로 넘긴다(연말 공고의 1월 마감).
    const year = +today.slice(0, 4);
    const mk = (y) => validIsoDate(`${y}-${String(md[1]).padStart(2, '0')}-${String(md[2]).padStart(2, '0')}`);
    let iso = mk(year);
    if (iso && iso < today) iso = mk(year + 1);
    if (iso) return { deadline: iso, deadline_type: 'date' };
  }
  return { deadline: null, deadline_type: 'unknown' };
}

/** 마감일이 지났는지(KST). 날짜가 없는 유형은 지나지 않은 것으로 본다. */
export function isExpired(posting, now = new Date()) {
  return posting.deadline_type === 'date' && posting.deadline < kstDateStr(now);
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decodeEntities(s) {
  return String(s ?? '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** HTML → 줄바꿈을 살린 평문. */
export function htmlToText(html) {
  if (!html) return '';
  return decodeEntities(
    String(html)
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
      .replace(/<li[^>]*>/gi, '- ')
      .replace(/<[^>]+>/g, ''),
  )
    .replace(/[ \t ﻿]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** 경력 표기 → entry | experienced | any | unknown. */
export function parseCareer(text) {
  const s = String(text ?? '');
  const entry = /신입|인턴|new\s*grad|entry/i.test(s);
  const exp = /경력|\d+\s*년|experienced|senior|시니어/i.test(s);
  if (/무관/.test(s) || (entry && exp)) return 'any';
  if (entry) return 'entry';
  if (exp) return 'experienced';
  return 'unknown';
}

/**
 * 공고 본문에서 요구 경력 연수의 하한을 읽는다. "경력 3년 이상", "5년 이상의 서버 개발 경험",
 * "최소 1년 이상의 실무 경험", "3+ years" 형태. 못 찾으면 null.
 */
export function minYearsFromText(text) {
  const s = String(text ?? '');
  const years = [];
  for (const m of s.matchAll(/(\d{1,2})\s*년\s*(?:이상|차\s*이상|~|-|\+)/g)) years.push(+m[1]);
  for (const m of s.matchAll(/경력\s*(\d{1,2})\s*년/g)) years.push(+m[1]);
  for (const m of s.matchAll(/(\d{1,2})\s*\+?\s*years?/gi)) years.push(+m[1]);
  const valid = years.filter((y) => y > 0 && y <= 30);
  return valid.length ? Math.min(...valid) : null;
}

/** career 인수(entry|experienced)와 공고 경력 조건이 양립하는지. 불명·무관은 통과시킨다. */
export function careerMatches(posting, wanted) {
  if (!wanted || posting.career === 'any' || posting.career === 'unknown') return true;
  return posting.career === wanted;
}

const LOCATION_ALIASES = {
  seoul: ['서울', 'seoul'],
  gyeonggi: ['경기', '판교', '분당', '성남', '수원', '과천', 'pangyo', 'bundang', 'gwacheon', 'gyeonggi'],
  busan: ['부산', 'busan'],
  incheon: ['인천', 'incheon'],
  daejeon: ['대전', 'daejeon'],
  daegu: ['대구', 'daegu'],
  gwangju: ['광주', 'gwangju'],
  remote: ['재택', '원격', 'remote'],
};
export const LOCATION_KEYS = Object.keys(LOCATION_ALIASES);

/** location 인수와 근무지가 양립하는지. 근무지 미상인 공고는 통과시킨다(누락보다 과잉 노출이 낫다). */
export function locationMatches(posting, wanted) {
  const list = (Array.isArray(wanted) ? wanted : [wanted]).filter(Boolean);
  if (list.length === 0 || !posting.location) return true;
  const loc = posting.location.toLowerCase();
  return list.some((w) => (LOCATION_ALIASES[w] || [w]).some((a) => loc.includes(a)));
}

/**
 * 키워드 매칭 — 제목·태그 대상(본문은 "PM" 같은 짧은 단어가 과다 매칭되어 제외).
 * 영문 3자 이하(PM, PO, QA…)는 단어 경계로만 매칭해 "PMO"·"APM" 오탐을 막는다.
 * 키워드가 비면 전부 통과.
 */
export function matchesKeywords(posting, keywords) {
  const kws = (keywords || []).map((k) => k.trim()).filter(Boolean);
  if (kws.length === 0) return true;
  const hay = [posting.title, ...(posting.tags || [])].join(' \n ');
  const hayNoSpace = hay.replace(/\s+/g, '').toLowerCase();
  return kws.some((kw) => {
    if (/^[A-Za-z]{1,3}$/.test(kw)) {
      return new RegExp(`(?<![A-Za-z])${kw}(?![A-Za-z])`, 'i').test(hay);
    }
    return hayNoSpace.includes(kw.replace(/\s+/g, '').toLowerCase());
  });
}

function normCompany(name) {
  return String(name ?? '')
    .replace(/\(주\)|㈜|주식회사|\(유\)|유한회사|\(사\)|\binc\.?|\bcorp\.?|\bco\.?,?\s*ltd\.?/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[\s·.,&-]/g, '')
    .toLowerCase();
}
function normTitle(title) {
  return String(title ?? '').replace(/[\s\[\]()<>·.,/|:_-]/g, '').toLowerCase();
}
export function dedupeKey(company, title) {
  return `${normCompany(company)}|${normTitle(title)}`;
}

/**
 * 어댑터 원시 결과 → 표준 공고. 필수: source, source_id, company, title, url.
 * deadline 은 원문 표기(deadline_raw)를 주면 parseDeadline 으로 변환한다.
 */
export function makePosting(p, now = new Date()) {
  const dl = p.deadline_type
    ? { deadline: p.deadline ?? null, deadline_type: p.deadline_type }
    : parseDeadline(p.deadline_raw, now);
  const company = String(p.company ?? '').trim();
  const title = String(p.title ?? '').replace(/\s+/g, ' ').trim();
  // 목록에 경력 표기가 없으면 본문의 요구 연수로 보완한다 ("5년 이상" 공고가 신입 검색에 섞이지 않게)
  let career = p.career || 'unknown';
  let careerMin = p.career_min ?? null;
  if (careerMin === null && p.body) careerMin = minYearsFromText(p.body);
  if (career === 'unknown' && careerMin !== null && careerMin >= 1) career = 'experienced';
  return {
    id: `${p.source}:${p.source_id}`,
    source: p.source,
    source_type: p.source_type || 'portal',
    via: p.via || null,
    company,
    title,
    url: p.url,
    deadline: dl.deadline,
    deadline_type: dl.deadline_type,
    career,
    career_min: careerMin,
    career_max: p.career_max ?? null,
    location: p.location ? String(p.location).trim() : null,
    employment_type: p.employment_type || null,
    posted_at: p.posted_at || null,
    tags: (p.tags || []).filter((t) => t !== null && t !== undefined).map((t) => String(t).trim()).filter(Boolean),
    body: p.body ? String(p.body) : null,
    dedupe_key: dedupeKey(company, title),
    also_on: [],
    is_new: null,
    fetched_at: now.toISOString(),
  };
}

// 같은 공고가 여러 채널에 있을 때 남길 우선순위 — 원 출처(기업 채용페이지)가 가장 정확하고,
// 집계 채널(고용24)은 다른 포털 공고를 재게시하므로 가장 뒤.
const SOURCE_RANK = { company: 0, portal: 1, aggregator: 2 };

/** dedupe_key 기준 중복 제거. 탈락한 쪽 id는 남은 공고의 also_on 에 기록한다. */
export function dedupePostings(postings) {
  const byKey = new Map();
  for (const p of postings) {
    const cur = byKey.get(p.dedupe_key);
    if (!cur) { byKey.set(p.dedupe_key, p); continue; }
    const better = (SOURCE_RANK[p.source_type] ?? 9) < (SOURCE_RANK[cur.source_type] ?? 9)
      || ((SOURCE_RANK[p.source_type] ?? 9) === (SOURCE_RANK[cur.source_type] ?? 9) && !cur.body && p.body);
    const [keep, drop] = better ? [p, cur] : [cur, p];
    keep.also_on = [...new Set([...keep.also_on, ...drop.also_on, drop.id])];
    // 탈락한 쪽에만 있는 정보는 보존
    if (!keep.body && drop.body) keep.body = drop.body;
    if (keep.deadline_type === 'unknown' && drop.deadline_type !== 'unknown') {
      keep.deadline = drop.deadline; keep.deadline_type = drop.deadline_type;
    }
    byKey.set(p.dedupe_key, keep);
  }
  return [...byKey.values()];
}

/** 마감 임박순 정렬(날짜 있는 공고 먼저, 그다음 상시·채용시·미확인). */
export function sortPostings(postings) {
  const rank = { date: 0, until_filled: 1, always: 1, unknown: 2 };
  return [...postings].sort((a, b) =>
    (rank[a.deadline_type] - rank[b.deadline_type])
    || String(a.deadline ?? '').localeCompare(String(b.deadline ?? ''))
    || a.company.localeCompare(b.company, 'ko'));
}

async function request(url, { fetchImpl = fetch, timeoutMs = 20000, headers = {} } = {}) {
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': UA, 'Accept-Language': 'ko-KR,ko;q=0.9,en;q=0.7', ...headers },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'follow',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res;
}
export async function fetchJson(url, opts) {
  const res = await request(url, { ...opts, headers: { Accept: 'application/json', ...(opts?.headers || {}) } });
  return JSON.parse(await res.text());
}
export async function fetchText(url, opts) {
  return (await request(url, opts)).text();
}
