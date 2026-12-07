/** 라인 채용 — careers.linecorp.com 정적 page-data JSON. 한국 근무지 공고만 반환한다. */
import { fetchJson, htmlToText, isoToKstDate, makePosting, parseCareer } from './common.mjs';

const BASE = 'https://careers.linecorp.com/page-data/ko/jobs';
const KOREA_CITIES = new Set(['Seoul', 'Bundang', 'Gwacheon', 'Pangyo', 'Seongnam']);

export const meta = { name: 'line', label: '라인', type: 'company', serverSearch: false };

const names = (arr) => (arr || []).map((x) => x.name).filter(Boolean);

export function toPosting(n, now) {
  return makePosting({
    source: 'line',
    source_type: 'company',
    source_id: n.strapiId,
    company: names(n.companies)[0] || 'LINE',
    title: n.title,
    url: `https://careers.linecorp.com/ko/jobs/${n.strapiId}`,
    ...(n.end_date && !n.until_filled
      ? { deadline_raw: isoToKstDate(n.end_date) }
      : { deadline: null, deadline_type: 'until_filled' }),
    career: parseCareer(n.title),
    location: names(n.cities).join(', '),
    employment_type: names(n.employment_type)[0],
    posted_at: isoToKstDate(n.start_date),
    tags: [...names(n.job_unit), ...names(n.job_fields)],
    body: n.content ? htmlToText(n.content) : null,
  }, now);
}

export async function search({ now = new Date(), ...opts } = {}) {
  const json = await fetchJson(`${BASE}/page-data.json`, opts);
  const edges = json?.result?.data?.allStrapiJobs?.edges || [];
  return edges
    .map((e) => e.node)
    .filter((n) => n.publish && n.is_public !== false && names(n.cities).some((c) => KOREA_CITIES.has(c)))
    .map((n) => toPosting(n, now));
}

export function ownsUrl(url) { return /careers\.linecorp\.com\/(ko|en|ja)\/jobs\/\d+/.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(/jobs\/(\d+)/)?.[1];
  const json = await fetchJson(`${BASE}/${id}/page-data.json`, opts);
  const n = json?.result?.data?.strapiJobs;
  return n ? toPosting(n, now) : null;
}
