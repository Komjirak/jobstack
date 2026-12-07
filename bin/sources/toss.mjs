/** 토스(계열사 포함) 채용 — toss.im 커리어 공개 API (Greenhouse 형식 응답). */
import { fetchJson } from './common.mjs';
import { toPosting as ghPosting } from './greenhouse.mjs';

const API = 'https://api-public.toss.im/api/v3/ipd-eggnog/career';

export const meta = { name: 'toss', label: '토스', type: 'company', serverSearch: false };

const toPosting = (job, now) => ghPosting(job, { source: 'toss', company: '토스' }, now);

export async function search({ now = new Date(), ...opts } = {}) {
  const json = await fetchJson(`${API}/job-groups`, { timeoutMs: 40000, ...opts });
  const seen = new Map();
  for (const group of json.success || []) {
    for (const job of group.jobs?.length ? group.jobs : [group.primary_job]) {
      if (job?.id) seen.set(job.id, job);
    }
  }
  return [...seen.values()].map((j) => toPosting(j, now));
}

export function ownsUrl(url) { return /toss\.im\/career\/job-detail\?.*gh_jid=\d+/.test(url); }

export async function detail(url, { now = new Date(), ...opts } = {}) {
  const id = url.match(/gh_jid=(\d+)/)?.[1];
  const json = await fetchJson(`${API}/jobs/${id}`, opts);
  return json.success ? toPosting(json.success, now) : null;
}
