/**
 * Greenhouse 채용 보드 — boards-api.greenhouse.io 공개 API.
 * 기본 등록: 당근(daangn). 관심 기업이 Greenhouse 를 쓰면 환경변수로 보드를 추가한다:
 *   JOBSTACK_GREENHOUSE_BOARDS="보드토큰:회사명,보드토큰2:회사명2"
 * (보드 토큰은 채용 페이지 URL boards.greenhouse.io/<토큰> 의 <토큰>)
 */
import { decodeEntities, fetchJson, htmlToText, isoToKstDate, makePosting, parseCareer } from './common.mjs';

const API = 'https://boards-api.greenhouse.io/v1/boards';
const DEFAULT_BOARDS = { daangn: '당근' };

export const meta = { name: 'greenhouse', label: '당근 외 Greenhouse 보드', type: 'company', serverSearch: false };

export function boards(env = process.env) {
  const out = { ...DEFAULT_BOARDS };
  for (const pair of String(env.JOBSTACK_GREENHOUSE_BOARDS || '').split(',')) {
    const [token, ...name] = pair.split(':');
    if (/^[a-z0-9_-]+$/i.test(token.trim())) out[token.trim()] = name.join(':').trim() || token.trim();
  }
  return out;
}

const metaValue = (job, re) => (job.metadata || []).find((m) => re.test(m.name) && typeof m.value === 'string')?.value;

export function toPosting(job, { source = 'greenhouse', company, token }, now) {
  return makePosting({
    source,
    source_type: 'company',
    source_id: token ? `${token}/${job.id}` : job.id,
    company: metaValue(job, /corporate|자회사|법인/i) || company || job.company_name,
    title: job.title,
    url: job.absolute_url,
    ...(job.application_deadline
      ? { deadline_raw: isoToKstDate(job.application_deadline) }
      : { deadline: null, deadline_type: 'until_filled' }),
    career: parseCareer(job.title),
    location: job.location?.name,
    employment_type: metaValue(job, /employment/i),
    posted_at: isoToKstDate(job.first_published),
    tags: [metaValue(job, /job category|직군/i), ...(job.departments || []).map((d) => d.name)],
    // content 는 HTML 이 엔티티로 한 번 더 인코딩되어 온다
    body: job.content ? htmlToText(decodeEntities(job.content)) : null,
  }, now);
}

export async function search({ now = new Date(), env, ...opts } = {}) {
  const out = [];
  const errors = [];
  for (const [token, company] of Object.entries(boards(env))) {
    try {
      const json = await fetchJson(`${API}/${token}/jobs?content=true`, opts);
      out.push(...(json.jobs || []).map((j) => toPosting(j, { company, token }, now)));
    } catch (err) {
      errors.push(`${token}: ${err.message}`);
    }
  }
  if (out.length === 0 && errors.length) throw new Error(errors.join('; '));
  return out;
}

export function ownsUrl(url) { return /about\.daangn\.com.*gh_jid=\d+|boards\.greenhouse\.io\/[^/]+\/jobs\/\d+/.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const direct = url.match(/boards\.greenhouse\.io\/([^/]+)\/jobs\/(\d+)/);
  const token = direct ? direct[1] : 'daangn';
  const id = direct ? direct[2] : url.match(/gh_jid=(\d+)/)?.[1];
  const job = await fetchJson(`${API}/${token}/jobs/${id}`, opts);
  return toPosting(job, { company: boards()[token], token }, now);
}
