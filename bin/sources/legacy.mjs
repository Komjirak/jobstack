/**
 * 기존 Playwright 수집기(fetch-jobs.mjs: 원티드·사람인·잡코리아·점핏)를 표준 스키마로 감싸는 어댑터.
 * 수집기는 자식 프로세스로 실행한다 — Playwright 미설치 환경에서는 조용히 빈 결과 + 사유를 돌려준다.
 * 원티드는 detail API 로 본문(JD) 조회도 지원한다.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchJson, makePosting, parseCareer } from './common.mjs';

const BIN = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(BIN, 'fetch-jobs.mjs');

const ID_PATTERNS = {
  wanted: /\/wd\/(\d+)/,
  saramin: /rec_idx=(\d+)/,
  jobkorea: /GI_Read\/(\d+)/,
  jumpit: /\/position\/(\d+)/,
};

export function toPosting(platform, j, now) {
  return makePosting({
    source: platform,
    source_type: 'portal',
    source_id: j.link?.match(ID_PATTERNS[platform])?.[1] || j.link,
    company: j.company,
    title: j.title,
    url: j.link,
    deadline_raw: j.deadline,
    career: parseCareer(j.title),
    tags: String(j.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
  }, now);
}

export function playwrightAvailable() {
  return existsSync(join(BIN, 'node_modules', 'playwright'));
}

function runFetchJobs(args, timeoutMs = 90000) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('timeout')); }, timeoutMs);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err += d; });
    child.on('error', (e) => { clearTimeout(timer); reject(e); });
    child.on('close', () => {
      clearTimeout(timer);
      try { resolve(JSON.parse(out)); } catch { reject(new Error(err.trim().split('\n').pop() || 'no output')); }
    });
  });
}

function portal(name, label) {
  return {
    meta: { name, label, type: 'portal', serverSearch: true, needsBrowser: true },
    async search({ keywords = [], limit = 20, career, location, now = new Date(), runner = runFetchJobs } = {}) {
      if (runner === runFetchJobs && !playwrightAvailable()) {
        throw new Error('browser_unavailable');
      }
      const seen = new Map();
      for (const kw of keywords) {
        const args = [name, kw, String(limit), career || ''];
        if (location) args.push(location);
        for (const j of await runner(args)) {
          const p = toPosting(name, j, now);
          seen.set(p.id, p);
        }
      }
      return [...seen.values()];
    },
  };
}

export const saramin = portal('saramin', '사람인');
export const jobkorea = portal('jobkorea', '잡코리아');
export const jumpit = portal('jumpit', '점핏');

export const wanted = {
  ...portal('wanted', '원티드'),
  ownsUrl(url) { return /wanted\.co\.kr\/wd\/\d+/.test(url); },
  async detail(url, { now = new Date(), ...opts } = {}) {
    const id = url.match(/\/wd\/(\d+)/)?.[1];
    const json = await fetchJson(`https://www.wanted.co.kr/api/v4/jobs/${id}`, opts);
    const job = json?.job;
    if (!job || job.status !== 'active' || job.hidden === true) return null; // 마감·비공개는 본문을 내주지 않는다
    const d = job.detail || {};
    const body = [
      d.intro && `[소개]\n${d.intro}`,
      d.main_tasks && `[주요 업무]\n${d.main_tasks}`,
      d.requirements && `[자격 요건]\n${d.requirements}`,
      d.preferred_points && `[우대 사항]\n${d.preferred_points}`,
    ].filter(Boolean).join('\n\n');
    return makePosting({
      source: 'wanted', source_type: 'portal', source_id: id,
      company: job.company?.name, title: job.position, url: `https://www.wanted.co.kr/wd/${id}`,
      ...(job.due_time ? { deadline_raw: String(job.due_time).slice(0, 10) } : { deadline: null, deadline_type: 'always' }),
      location: job.address?.full_location || job.address?.location,
      tags: (job.skill_tags || []).map((t) => t.title),
      body,
    }, now);
  },
};
