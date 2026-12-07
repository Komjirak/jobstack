#!/usr/bin/env node
/**
 * 채용 소스 어댑터·수집기 회귀 테스트 — 네트워크 없이 순수 함수와 주입형 소스만 검증한다.
 * 실행: node test/test-sources.mjs
 */
import assert from 'node:assert/strict';
import {
  parseDeadline, isExpired, matchesKeywords, dedupeKey, dedupePostings, makePosting,
  parseCareer, careerMatches, locationMatches, htmlToText, sortPostings, minYearsFromText,
} from '../bin/sources/common.mjs';
import { parseRows, toPosting as work24Posting, parseDetail } from '../bin/sources/work24.mjs';
import { toPosting as kakaoPosting } from '../bin/sources/kakao.mjs';
import { toPosting as woowaPosting } from '../bin/sources/woowahan.mjs';
import { toPosting as ghPosting, boards } from '../bin/sources/greenhouse.mjs';
import { toPosting as legacyPosting, saramin } from '../bin/sources/legacy.mjs';
import { resolveSources, sourceForUrl } from '../bin/sources/index.mjs';
import { collect, markNew, parseArgs } from '../bin/collect-jobs.mjs';

let pass = 0, fail = 0;
async function test(name, fn) {
  try { await fn(); pass++; console.log(`[PASS] ${name}`); }
  catch (err) { fail++; console.log(`[FAIL] ${name}\n       ${err.message}`); }
}

// KST 2026-12-07 정오
const NOW = new Date('2026-12-07T03:00:00Z');
const mk = (o) => makePosting({ source: 's', source_id: '1', company: 'A', title: 'T', url: 'u', ...o }, NOW);

await test('parseDeadline: 표기별 정규화', () => {
  assert.deepEqual(parseDeadline('2026-12-20', NOW), { deadline: '2026-12-20', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('2026.12.31 10:00:00', NOW), { deadline: '2026-12-31', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('20261231', NOW), { deadline: '2026-12-31', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('12/20(일) 마감', NOW), { deadline: '2026-12-20', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('3일 후 마감', NOW), { deadline: '2026-12-10', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('D-7', NOW), { deadline: '2026-12-14', deadline_type: 'date' });
  assert.deepEqual(parseDeadline('오늘 마감!', NOW), { deadline: '2026-12-07', deadline_type: 'date' });
  assert.equal(parseDeadline('상시채용', NOW).deadline_type, 'always');
  assert.equal(parseDeadline('채용시마감', NOW).deadline_type, 'until_filled');
  assert.equal(parseDeadline('마감일 미확인', NOW).deadline_type, 'unknown');
  assert.equal(parseDeadline('', NOW).deadline_type, 'unknown');
});

await test('parseDeadline: 연말 MM/DD 는 내년으로 롤오버, 2099+ 는 무기한', () => {
  assert.equal(parseDeadline('01/05(화) 마감', NOW).deadline, '2027-01-05');
  assert.equal(parseDeadline('9999-12-31 00:00:00', NOW).deadline_type, 'until_filled');
  assert.equal(parseDeadline('2026-13-45', NOW).deadline_type, 'unknown');
});

await test('isExpired: KST 오늘 마감은 유효, 어제는 만료, 날짜 없는 유형은 유효', () => {
  assert.equal(isExpired(mk({ deadline_raw: '2026-12-07' }), NOW), false);
  assert.equal(isExpired(mk({ deadline_raw: '2026-12-06' }), NOW), true);
  assert.equal(isExpired(mk({ deadline_raw: '상시채용' }), NOW), false);
  // UTC 로는 12-06 이지만 KST 로는 12-07 인 시각 — KST 기준으로 판정해야 한다
  assert.equal(isExpired(mk({ deadline_raw: '2026-12-06' }), new Date('2026-12-06T16:00:00Z')), true);
});

await test('matchesKeywords: 짧은 영문은 단어 경계, 한글은 공백 무시', () => {
  const p = (title, tags = []) => mk({ title, tags });
  assert.equal(matchesKeywords(p('게임 기술PM 영입'), ['PM']), true);
  assert.equal(matchesKeywords(p('PMO 담당자'), ['PM']), false);
  assert.equal(matchesKeywords(p('APM 엔지니어'), ['PM']), false);
  assert.equal(matchesKeywords(p('서비스기획자 모집'), ['서비스 기획']), true);
  assert.equal(matchesKeywords(p('Senior product manager'), ['Product Manager']), true);
  assert.equal(matchesKeywords(p('Backend Engineer', ['Product Manager']), ['Product Manager']), true);
  assert.equal(matchesKeywords(p('Backend Engineer'), ['PM', '기획']), false);
  assert.equal(matchesKeywords(p('아무 공고'), []), true);
});

await test('dedupe: 법인 표기·공백 차이를 같은 공고로 보고 기업 채널을 남긴다', () => {
  assert.equal(dedupeKey('(주)카카오', 'Product Owner (배송)'), dedupeKey('카카오', 'product owner(배송)'));
  const portal = mk({ source: 'work24', source_type: 'aggregator', source_id: 'x', company: '㈜당근', title: 'PM - 광고', deadline_raw: '2026-12-20' });
  const company = mk({ source: 'greenhouse', source_type: 'company', source_id: 'y', company: '당근', title: 'PM-광고', body: '본문' });
  const out = dedupePostings([portal, company]);
  assert.equal(out.length, 1);
  assert.equal(out[0].source, 'greenhouse');
  assert.deepEqual(out[0].also_on, ['work24:x']);
  assert.equal(out[0].deadline, '2026-12-20', '탈락한 쪽의 마감일은 보존');
});

await test('career/location 필터: 불명·미상은 통과', () => {
  assert.equal(parseCareer('신입/경력'), 'any');
  assert.equal(parseCareer('경력 3년 이상'), 'experienced');
  assert.equal(parseCareer('Product Owner'), 'unknown');
  assert.equal(careerMatches(mk({ career: 'experienced' }), 'entry'), false);
  assert.equal(careerMatches(mk({ career: 'unknown' }), 'entry'), true);
  assert.equal(locationMatches(mk({ location: '판교' }), 'gyeonggi'), true);
  assert.equal(locationMatches(mk({ location: '부산 해운대구' }), 'seoul'), false);
  assert.equal(locationMatches(mk({}), 'seoul'), true);
});

await test('본문 요구 연수로 경력 보완, 다중 지역, 태그 정리', () => {
  assert.equal(minYearsFromText('5년 이상의 서버 개발 경험, 혹은 이에 준하는 역량'), 5);
  assert.equal(minYearsFromText('최소 1년 이상의 실무 경험 / 경력 3년'), 1);
  assert.equal(minYearsFromText('3+ years of experience'), 3);
  assert.equal(minYearsFromText('2021년 설립, 4년제 대학 졸업'), null);
  const p = mk({ title: 'Backend Engineer', body: '자격요건\n- 서버 개발 경력 5년 이상', tags: [undefined, 'Backend', null] });
  assert.equal(p.career, 'experienced');
  assert.equal(p.career_min, 5);
  assert.deepEqual(p.tags, ['Backend']);
  assert.equal(careerMatches(p, 'entry'), false);
  assert.equal(mk({ title: 'x', career: 'any', body: '경력 3년 이상' }).career, 'any', '목록의 명시 표기가 우선');
  assert.equal(locationMatches(mk({ location: '판교' }), ['seoul', 'gyeonggi']), true);
  assert.equal(locationMatches(mk({ location: '부산' }), ['seoul', 'gyeonggi']), false);
  assert.equal(locationMatches(mk({ location: '부산' }), []), true);
});

await test('htmlToText: 태그·엔티티 제거, 목록은 줄바꿈 유지', () => {
  assert.equal(htmlToText('<p>A &amp; B</p><ul><li>one</li><li>two&nbsp;2</li></ul><script>x()</script>'), 'A & B\n- one\n- two 2');
});

const WORK24_HTML = `<table><tbody>
<tr id="list1"><td><input class="vtalm3" type="checkbox" id="chkboxWantedAuthNo0" value="52055626|CJK|㈜아이센스|2026년 수시채용(신입/경력) | PM"/>
<a href="#none" class="cp_name underline_hover">㈜아이센스</a><span class="label_box ml08"><span class="tbl_label brown">중견</span></span>
<a href="/wk/a/b/1500/empDetailAuthView.do?wantedAuthNo=52055626&infoTypeCd=CJK&infoTypeGroup=tb_workinfogubun" data-emp-detail > 2026년 수시채용... </a>
<img src="/x.png" alt="정보제공처 잡코리아"></td>
<td><ul><li class="dollar"><span class="item b1_sb"> 회사내규에 따름 </span></li>
<li class="member"><span class="item sm"> 신입/경력 </span><span class="item sm"> 대졸(2~3년) </span></li>
<li class="site"><p> 서울 서초구 등 </p></li></ul></td>
<td><script>var x='마감일 : 1999-01-01';</script><p class="s1_r">마감일 : 2026-12-20</p><p class="s1_r">등록일 : 2026-12-07</p></td></tr>
<tr id="list2"><td><input type="checkbox" id="chkboxWantedAuthNo1" value="401568|CWT|임팩티브에이아이|Product Manager"/>
<a href="/wk/a/b/1500/empDetailAuthView.do?wantedAuthNo=401568&amp;infoTypeCd=CWT&amp;infoTypeGroup=tb_workinfogubun" data-emp-detail>Product Manager</a>
<img alt="정보제공처 원티드"></td><td></td><td><p class="s1_r">등록일 : 2026-12-01</p></td></tr>
<tr id="list3"><td>링크 없는 행</td></tr>
</tbody></table>`;

await test('work24 parseRows: 체크박스 value 에서 잘리지 않은 제목, 제휴 출처, 마감일', () => {
  const rows = parseRows(WORK24_HTML);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title, '2026년 수시채용(신입/경력) | PM');
  assert.equal(rows[0].company, '㈜아이센스');
  assert.equal(rows[0].via, '잡코리아');
  assert.equal(rows[0].deadline, '2026-12-20', 'script 안의 날짜는 무시');
  const p = work24Posting(rows[0], NOW);
  assert.equal(p.id, 'work24:CJK-52055626');
  assert.equal(p.career, 'any');
  assert.equal(p.location, '서울 서초구 등');
  assert.ok(p.url.startsWith('https://www.work24.go.kr/wk/a/b/1500/empDetailAuthView.do?wantedAuthNo=52055626&infoTypeCd=CJK'));
  const p2 = work24Posting(rows[1], NOW);
  assert.equal(p2.deadline_type, 'until_filled', '마감일 없는 행은 채용시까지');
  assert.ok(!p2.url.includes('&amp;'));
});

await test('work24 parseDetail: 메뉴·담당자 영역 제외', () => {
  const html = `<title>채용정보 상세</title><nav>일자리 찾기</nav><h2>채용정보 상세</h2>
    <p class="corp_info">에픽모바일</p><strong class="title">skill PO</strong>
    <h3>모집요강</h3><p>직무내용 본문</p><h3>채용 담당자</h3><p>전화번호</p>`;
  const d = parseDetail(html);
  assert.equal(d.company, '에픽모바일');
  assert.equal(d.title, 'skill PO');
  assert.ok(d.body.startsWith('모집요강') && d.body.includes('직무내용 본문') && !d.body.includes('전화번호'));
});

await test('기업 어댑터 정규화: 카카오·우아한형제들·Greenhouse', () => {
  const k = kakaoPosting({
    realId: 'P-1', jobOfferTitle: 'PO (경력)', companyName: '카카오', endDate: null, locationName: '판교',
    qualification: '- 3년 이상<br/>- SQL', skillSetList: [{ skillSetName: 'Data' }], jobPartName: '테크',
  }, NOW);
  assert.equal(k.url, 'https://careers.kakao.com/jobs/P-1');
  assert.equal(k.deadline_type, 'until_filled');
  assert.equal(k.career, 'experienced');
  assert.ok(k.body.includes('[자격 요건·우대]\n- 3년 이상\n- SQL'));

  const w = woowaPosting({
    recruitNumber: 'R1', recruitName: '기획', isUnlimitedEndDate: false, recruitCloseDate: '2026-12-31 23:59:00',
    careerRestrictionMinYears: 0, careerRestrictionMaxYears: 3,
  }, NOW);
  assert.equal(w.deadline, '2026-12-31');
  assert.equal(w.career, 'any');
  assert.equal(woowaPosting({ recruitNumber: 'R2', recruitName: 'x', isUnlimitedEndDate: true, careerRestrictionMinYears: 10 }, NOW).career, 'experienced');

  const g = ghPosting({
    id: 5, title: 'Product Manager', absolute_url: 'https://about.daangn.com?gh_jid=5', location: { name: 'SEOUL' },
    metadata: [{ name: 'Corporate', value: '당근페이' }], content: '&lt;p&gt;우대&amp;amp;자격&lt;/p&gt;',
    first_published: '2026-12-01T20:00:00-05:00',
  }, { company: '당근', token: 'daangn' }, NOW);
  assert.equal(g.id, 'greenhouse:daangn/5');
  assert.equal(g.company, '당근페이');
  assert.equal(g.body, '우대&자격');
  assert.equal(g.posted_at, '2026-12-02', 'UTC-5 저녁은 KST 다음 날');
});

await test('greenhouse boards: 환경변수로 보드 추가, 잘못된 토큰은 무시', () => {
  const b = boards({ JOBSTACK_GREENHOUSE_BOARDS: 'acme:에이크미, bad token:x,solo' });
  assert.equal(b.daangn, '당근');
  assert.equal(b.acme, '에이크미');
  assert.equal(b.solo, 'solo');
  assert.equal(Object.keys(b).length, 3);
});

await test('legacy 어댑터: fetch-jobs.mjs 출력 → 표준 스키마', async () => {
  const p = legacyPosting('jobkorea', {
    company: '회사', title: '백엔드 (신입)', deadline: '12/20(일) 마감',
    link: 'https://www.jobkorea.co.kr/Recruit/GI_Read/12345', skills: 'Java, Spring',
  }, NOW);
  assert.equal(p.id, 'jobkorea:12345');
  assert.equal(p.deadline, '2026-12-20');
  assert.deepEqual(p.tags, ['Java', 'Spring']);
  const calls = [];
  const out = await saramin.search({
    keywords: ['a', 'b'], limit: 5, career: 'entry', location: 'seoul', now: NOW,
    runner: async (args) => { calls.push(args); return [{ company: 'C', title: 'T', deadline: '상시채용', link: 'https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=9' }]; },
  });
  assert.deepEqual(calls[0], ['saramin', 'a', '5', 'entry', 'seoul']);
  assert.equal(out.length, 1, '키워드 간 중복은 id 로 제거');
});

await test('레지스트리: 그룹 해석, URL → 소스', () => {
  assert.deepEqual(resolveSources('companies').names, ['naver', 'kakao', 'line', 'woowahan', 'toss', 'greenhouse']);
  assert.deepEqual(resolveSources('kakao,work24,nope'), { names: ['kakao', 'work24'], unknown: ['nope'] });
  assert.ok(!resolveSources('light').names.some((n) => ['wanted', 'saramin', 'jobkorea', 'jumpit'].includes(n)));
  assert.equal(sourceForUrl('https://www.wanted.co.kr/wd/123')[0], 'wanted');
  assert.equal(sourceForUrl('https://toss.im/career/job-detail?gh_jid=1')[0], 'toss');
  assert.equal(sourceForUrl('https://careers.kakao.com/jobs/P-14324')[0], 'kakao');
  assert.equal(sourceForUrl('https://careers.kakao.com/jobs/S-4785')[0], 'kakao');
  assert.equal(sourceForUrl('https://example.com/'), null);
});

await test('collect: 필터·중복 제거·채널별 실패 격리', async () => {
  const src = (name, type, postings, extra = {}) => ({
    meta: { name, type, serverSearch: false, ...extra },
    search: async () => postings.map((o, i) => makePosting({ source: name, source_type: type, source_id: i, url: 'u', ...o }, NOW)),
  });
  const sources = {
    co: src('co', 'company', [
      { company: '당근', title: 'Product Manager', body: 'b' },
      { company: '당근', title: 'Backend Engineer' },
      { company: '당근', title: 'PM (마감)', deadline_raw: '2026-12-01' },
    ]),
    agg: src('agg', 'aggregator', [
      { company: '(주)당근', title: 'product manager', deadline_raw: '2026-12-25' },
      { company: '부산회사', title: 'PM', location: '부산 해운대구', deadline_raw: '2026-12-10' },
      { company: '서울회사', title: 'PM', location: '서울 강남구', deadline_raw: '2026-12-09' },
    ]),
    broken: { meta: { name: 'broken', type: 'portal' }, search: async () => { throw new Error('HTTP 403'); } },
    heavy: { meta: { name: 'heavy', type: 'portal', needsBrowser: true }, search: async () => { throw new Error('browser_unavailable'); } },
  };
  const { postings, report } = await collect({
    names: ['co', 'agg', 'broken', 'heavy'], keywords: ['PM', 'Product Manager'], location: 'seoul', now: NOW, sources,
  });
  assert.deepEqual(postings.map((p) => `${p.company}/${p.title}`), ['서울회사/PM', '당근/Product Manager']);
  assert.equal(postings[1].source, 'co');
  assert.equal(postings[1].deadline, '2026-12-25');
  assert.equal(report.broken.status, 'error');
  assert.equal(report.heavy.status, 'skipped');
  assert.equal(report.co.count, 1);
});

await test('markNew: 첫 실행은 전부 신규, also_on 으로 본 공고는 신규 아님', () => {
  const a = mk({ source_id: 'a' }), b = mk({ source_id: 'b' });
  b.also_on = ['x:9'];
  assert.deepEqual(markNew([a, b], null).map((p) => p.is_new), [true, true]);
  assert.deepEqual(markNew([a, b], { 'x:9': '2026-12-01' }).map((p) => p.is_new), [true, false]);
});

await test('sortPostings / parseArgs', () => {
  const s = sortPostings([mk({ deadline_raw: '상시채용', company: 'B' }), mk({ deadline_raw: '2026-12-20', company: 'C' }), mk({ deadline_raw: '2026-12-09', company: 'D' }), mk({ company: 'E' })]);
  assert.deepEqual(s.map((p) => p.company), ['D', 'C', 'B', 'E']);
  assert.deepEqual(parseArgs(['search', '--keywords', 'a,b', '--loose', '--limit', '5', 'x']),
    { command: 'search', flags: { keywords: 'a,b', loose: true, limit: '5' }, positional: ['x'] });
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
