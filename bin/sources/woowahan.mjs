/** 우아한형제들(배달의민족) 채용 — career.woowahan.com 공개 API. */
import { fetchJson, htmlToText, makePosting } from './common.mjs';

const API = 'https://career.woowahan.com/w1/recruits';
const MAX_PAGES = 5;

export const meta = { name: 'woowahan', label: '우아한형제들', type: 'company', serverSearch: false };

function career(min, max) {
  if (min == null || min < 0) return 'unknown';
  if (min === 0 && (max == null || max <= 0)) return 'entry';
  if (min === 0) return 'any';
  return 'experienced';
}

export function toPosting(r, now) {
  const min = r.careerRestrictionMinYears, max = r.careerRestrictionMaxYears;
  return makePosting({
    source: 'woowahan',
    source_type: 'company',
    source_id: r.recruitNumber,
    company: '우아한형제들',
    title: r.recruitName,
    url: `https://career.woowahan.com/recruitment/${r.recruitNumber}/detail`,
    ...(r.isUnlimitedEndDate
      ? { deadline: null, deadline_type: 'until_filled' }
      : { deadline_raw: String(r.recruitCloseDate || r.recruitEndDate || '').slice(0, 10) }),
    career: career(min, max),
    career_min: min >= 0 ? min : null,
    career_max: max >= 0 ? max : null,
    posted_at: r.recruitOpenDate ? String(r.recruitOpenDate).slice(0, 10) : null,
    tags: [r.recruitSubTitle],
    body: r.recruitContents ? htmlToText(r.recruitContents) : null,
  }, now);
}

export async function search({ now = new Date(), ...opts } = {}) {
  const out = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const q = new URLSearchParams({
      category: '', recruitCampaignSeq: '0', page: String(page), size: '50', sort: 'updateDate,desc',
    });
    const json = await fetchJson(`${API}?${q}`, opts);
    const list = json?.data?.list || [];
    out.push(...list.filter((r) => !r.isHidden && !r.recruitDeleteYn));
    if (page + 1 >= (json?.data?.totalPageNumber || 1)) break;
  }
  return out.map((r) => toPosting(r, now));
}

export function ownsUrl(url) { return /career\.woowahan\.com\/recruitment\/R\d+/.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(/recruitment\/(R\d+)/)?.[1];
  const json = await fetchJson(`${API}/${id}`, opts);
  return json?.data ? toPosting(json.data, now) : null;
}
