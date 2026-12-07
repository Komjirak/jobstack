#!/usr/bin/env node
/**
 * 다채널 채용공고 수집기 — 포털·공공 집계·기업 채용페이지를 한 번에 조회해
 * 표준 공고 스키마(docs/posting-schema.md)로 정규화·마감 필터·중복 제거한 JSON 을 출력한다.
 *
 * 사용법:
 *   collect-jobs.mjs search --keywords "프로덕트 매니저,PM" [--sources all] [--career entry|experienced]
 *                           [--location seoul,gyeonggi] [--limit 20] [--with-body] [--loose] [--out FILE]
 *   collect-jobs.mjs watch  [--sources companies] [--keywords "..."]   # 지난 실행 이후 새로 뜬 공고만
 *   collect-jobs.mjs jd <공고 URL> [<URL>...]                           # 공고 본문(JD) 확보
 *   collect-jobs.mjs sources                                           # 지원 채널 목록
 *
 * --sources: all | portals | companies | light(브라우저 불필요) | 채널명 쉼표 나열
 * 상태 디렉토리: $JOBSTACK_STATE_DIR (기본 ~/.jobstack) — watch 의 열람 이력(job-cache/seen.json) 저장.
 * 종료 코드: 0 정상 / 1 인수 오류 / 2 전 채널 수집 실패
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  careerMatches, dedupePostings, isExpired, kstDateStr, locationMatches, matchesKeywords,
  sortPostings, LOCATION_KEYS,
} from './sources/common.mjs';
import { GROUPS, SOURCES, resolveSources, sourceForUrl } from './sources/index.mjs';

const BROWSER_HINT = 'Playwright 미설치 — bin/ 에서 npm install 후 사용 가능';

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  const positional = [];
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = rest[i + 1];
      if (next === undefined || next.startsWith('--')) flags[key] = true;
      else { flags[key] = next; i++; }
    } else positional.push(a);
  }
  return { command, flags, positional };
}

function stateDir() {
  return process.env.JOBSTACK_STATE_DIR || join(homedir(), '.jobstack');
}
function seenPath() { return join(stateDir(), 'job-cache', 'seen.json'); }
export function loadSeen(path = seenPath()) {
  try { return JSON.parse(readFileSync(path, 'utf8')); } catch { return null; }
}
function saveSeen(seen, path = seenPath()) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(seen, null, 1));
}

/**
 * 수집 본체 — sources 는 주입 가능(테스트용).
 * 반환: { postings, report } — report[name] = { status: ok|error|skipped, count, error? }
 */
export async function collect({
  names, keywords, career, location, limit = 20, loose = false, now = new Date(), sources = SOURCES,
}) {
  const report = {};
  const all = [];

  async function runOne(name) {
    const src = sources[name];
    try {
      const locs = Array.isArray(location) ? location.filter(Boolean) : [location].filter(Boolean);
      let raw;
      if (src.meta.needsBrowser && locs.length > 1) {
        // 브라우저 포털은 지역을 검색 조건으로 넘기므로 지역마다 한 번씩 조회해 합친다
        const merged = new Map();
        for (const loc of locs) for (const p of await src.search({ keywords, career, location: loc, limit, now })) merged.set(p.id, p);
        raw = [...merged.values()];
      } else {
        raw = await src.search({ keywords, career, location: locs[0] || '', limit, now });
      }
      const kept = raw
        // 서버 검색이 있어도 제목·태그로 한 번 더 거른다 — 고용24는 전문(全文) 매칭이고
        // 카카오는 고정 노출 공고를 검색어와 무관하게 끼워 넣는다. --loose 로 해제.
        .filter((p) => loose || matchesKeywords(p, keywords))
        .filter((p) => !isExpired(p, now))
        .filter((p) => careerMatches(p, career))
        .filter((p) => locationMatches(p, location));
      const sliced = sortPostings(kept).slice(0, limit);
      report[name] = { status: 'ok', fetched: raw.length, count: sliced.length };
      all.push(...sliced);
    } catch (err) {
      const skipped = err.message === 'browser_unavailable';
      report[name] = { status: skipped ? 'skipped' : 'error', count: 0, error: skipped ? BROWSER_HINT : err.message };
    }
  }

  const light = names.filter((n) => !sources[n].meta.needsBrowser);
  const heavy = names.filter((n) => sources[n].meta.needsBrowser);
  await Promise.all([
    ...light.map(runOne),
    // 브라우저 채널은 메모리 사용이 커서 순차 실행
    (async () => { for (const n of heavy) await runOne(n); })(),
  ]);

  return { postings: sortPostings(dedupePostings(all)), report };
}

/** seen 이력으로 is_new 표시. seen 이 null(첫 실행)이면 전부 새 공고. */
export function markNew(postings, seen) {
  for (const p of postings) {
    p.is_new = !seen || !([p.id, ...p.also_on].some((id) => seen[id]));
  }
  return postings;
}

function emit(obj, out) {
  const text = JSON.stringify(obj, null, 2) + '\n';
  if (out && out !== true) { mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, text); }
  return new Promise((resolve) => process.stdout.write(out && out !== true ? `${out}\n` : text, resolve));
}

async function cmdSearch(flags, { watch }) {
  const keywords = String(flags.keywords === true ? '' : flags.keywords || '').split(',').map((s) => s.trim()).filter(Boolean);
  const { names, unknown } = resolveSources(flags.sources === true ? '' : flags.sources || (watch ? 'companies' : 'all'));
  const career = flags.career === true ? '' : (flags.career || '').toLowerCase();
  const locations = String(flags.location === true ? '' : flags.location || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (unknown.length) return fail(`알 수 없는 채널: ${unknown.join(', ')} (사용 가능: ${Object.keys(SOURCES).join(', ')} / 그룹: ${Object.keys(GROUPS).join(', ')})`);
  if (career && !['entry', 'experienced'].includes(career)) return fail('--career 는 entry | experienced');
  if (locations.some((l) => !LOCATION_KEYS.includes(l))) return fail(`--location 은 ${LOCATION_KEYS.join(' | ')} (쉼표로 여러 개)`);
  if (!watch && keywords.length === 0) return fail('search 는 --keywords 가 필요합니다 (쉼표로 여러 개)');
  // 키워드 없이 포털을 돌리면 무의미한 전량 수집이 되므로 watch 무키워드는 기업 채널만 허용
  const noKeywordPortals = keywords.length === 0 ? names.filter((n) => SOURCES[n].meta.type !== 'company') : [];
  if (noKeywordPortals.length) return fail(`키워드 없이는 기업 채널만 조회할 수 있습니다 (제외 필요: ${noKeywordPortals.join(', ')})`);

  const now = new Date();
  const limit = Math.max(1, parseInt(flags.limit, 10) || (watch ? 50 : 20));
  const { postings, report } = await collect({ names, keywords, career, location: locations, limit, loose: !!flags.loose, now });

  // is_new 는 열람 이력이 있을 때만 의미가 있다 — 이력 없는 search 에서는 null 로 둔다
  const seen = loadSeen();
  if (watch || seen) markNew(postings, seen);
  const result = watch ? postings.filter((p) => p.is_new) : postings;
  if (watch) {
    const next = seen || {};
    const today = kstDateStr(now);
    for (const p of postings) for (const id of [p.id, ...p.also_on]) next[id] ??= today;
    saveSeen(next);
  }

  const output = {
    generated_at: now.toISOString(),
    today_kst: kstDateStr(now),
    mode: watch ? 'watch' : 'search',
    first_run: watch ? seen === null : undefined,
    query: { keywords, career: career || null, locations, sources: names, limit_per_source: limit },
    sources: report,
    total: result.length,
    postings: result.map((p) => {
      const { body, ...rest } = p;
      return flags['with-body'] ? p : { ...rest, has_body: !!body };
    }),
  };
  await emit(output, flags.out);
  const anyOk = Object.values(report).some((r) => r.status === 'ok');
  process.exit(anyOk ? 0 : 2);
}

async function cmdJd(urls) {
  if (urls.length === 0) return fail('jd <공고 URL> [<URL>...]');
  const results = [];
  for (const url of urls) {
    const hit = sourceForUrl(url);
    if (!hit) { results.push({ url, status: 'unsupported' }); continue; }
    try {
      const posting = await hit[1].detail(url, {});
      results.push(posting?.body
        ? { url, status: 'ok', posting }
        : { url, status: posting ? 'no_body' : 'closed_or_missing' });
    } catch (err) {
      results.push({ url, status: 'error', error: err.message });
    }
  }
  await emit(results);
  process.exit(results.some((r) => r.status === 'ok') ? 0 : 2);
}

async function cmdSources() {
  await emit({
    groups: GROUPS,
    sources: Object.entries(SOURCES).map(([name, s]) => ({
      name, label: s.meta.label, type: s.meta.type,
      needs_browser: !!s.meta.needsBrowser, jd: typeof s.detail === 'function',
    })),
  });
}

function fail(msg) {
  process.stderr.write(`${msg}\n`);
  process.exit(1);
}

// 직접 실행일 때만 CLI 동작 (테스트는 함수만 import)
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const { command, flags, positional } = parseArgs(process.argv.slice(2));
  if (command === 'search') await cmdSearch(flags, { watch: false });
  else if (command === 'watch') await cmdSearch(flags, { watch: true });
  else if (command === 'jd') await cmdJd(positional);
  else if (command === 'sources') await cmdSources();
  else fail('Usage: collect-jobs.mjs <search|watch|jd|sources> [옵션] — 파일 상단 주석 참조');
}
