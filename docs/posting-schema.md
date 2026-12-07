# 표준 공고 스키마 (posting)

채널마다 다른 공고 형식을 하나로 맞춘 계약. `bin/collect-jobs.mjs`가 이 형식으로 출력하고, job-search·apply 스킬과 매칭·이력서 단계가 이 형식만 읽는다. 구현 단일 소스는 `bin/sources/common.mjs`의 `makePosting`.

## 필드

| 필드 | 타입 | 설명 |
|---|---|---|
| `id` | string | `<source>:<source_id>` — 채널 내 고유 |
| `source` | string | 채널명 (`work24`, `wanted`, `saramin`, `jobkorea`, `jumpit`, `naver`, `kakao`, `line`, `woowahan`, `toss`, `greenhouse`) |
| `source_type` | string | `company`(기업 채용페이지) / `portal`(채용 포털) / `aggregator`(집계 채널) |
| `via` | string\|null | 집계 채널이 밝힌 원 출처 (고용24 → "원티드", "사람인" 등) |
| `company` | string | 회사명 (원문 표기) |
| `title` | string | 공고 제목 |
| `url` | string | 공고 URL (`https://` 포함 전체) |
| `deadline` | string\|null | `YYYY-MM-DD` (KST). `deadline_type`이 `date`일 때만 값이 있다 |
| `deadline_type` | string | `date` / `always`(상시채용) / `until_filled`(채용 시 마감) / `unknown`(미확인) |
| `career` | string | `entry` / `experienced` / `any`(신입·경력 모두) / `unknown` |
| `career_min`, `career_max` | int\|null | 요구 경력 연수. 채널이 주지 않으면 본문의 "N년 이상" 표기에서 하한을 읽는다 |
| `location` | string\|null | 근무지 원문 |
| `employment_type` | string\|null | 고용 형태 원문 |
| `posted_at` | string\|null | 게시일 `YYYY-MM-DD` |
| `tags` | string[] | 직군·기술·분류 태그 |
| `body` | string\|null | 공고 본문(JD) 평문. 검색 출력에서는 생략되고 `has_body`만 표시 (`--with-body`로 포함) |
| `dedupe_key` | string | 회사명·제목 정규화 키 — 채널 간 중복 판정용 |
| `also_on` | string[] | 중복으로 합쳐진 다른 채널의 `id` |
| `is_new` | bool\|null | 지난 `watch` 실행 이후 처음 본 공고인지. 열람 이력이 없는 `search`에서는 null |
| `fetched_at` | string | 수집 시각 (UTC ISO 8601) |

## 규칙

- **마감 판정은 KST 기준.** `deadline_type: date`이고 `deadline`이 오늘(KST) 이전인 공고는 수집기가 출력에서 제외한다. `unknown`은 제외하지 않으므로, 사용자에게 보일 때 "마감일 미확인" 라벨을 붙인다.
- **중복 제거 우선순위**는 `company` > `portal` > `aggregator`. 원 출처에 가까운 쪽을 남기고, 탈락한 쪽에만 있던 마감일·본문은 남은 공고로 옮긴다.
- **본문이 없는 공고에는 매칭 점수를 매기지 않는다.** `collect-jobs.mjs jd <url>`로 본문을 확보한 뒤 산출한다 (`docs/matching-rubric.md`).
- 원티드 공고의 생사 판정은 기존 규칙 그대로 `fetch-jobs.mjs verify`만 신뢰한다.

## 수집기 출력 봉투

```json
{
  "generated_at": "2026-12-07T03:00:00.000Z",
  "today_kst": "2026-12-07",
  "mode": "search",
  "query": { "keywords": ["PM"], "career": null, "locations": ["seoul", "gyeonggi"], "sources": ["work24", "kakao"], "limit_per_source": 20 },
  "sources": {
    "work24": { "status": "ok", "fetched": 186, "count": 8 },
    "saramin": { "status": "skipped", "count": 0, "error": "Playwright 미설치 — …" }
  },
  "total": 17,
  "postings": [ { "id": "kakao:P-14402", "…": "…" } ]
}
```

- `sources.<채널>.status`: `ok` / `error`(차단·장애) / `skipped`(브라우저 미설치). 한 채널이 실패해도 나머지는 그대로 반환된다.
- 실패·생략된 채널은 사용자 출력에서 "이번 검색에 포함되지 않은 채널"로 한 줄 알린다(원인 서술은 하지 않는다 — guardrails §2).

## 새 채널 추가

1. `bin/sources/<채널>.mjs` 작성 — `meta`, `search({keywords, career, location, limit, now})`, 선택적으로 `ownsUrl(url)`·`detail(url)`을 export.
2. `bin/sources/index.mjs`의 `SOURCES`와 그룹에 등록.
3. 정규화 함수(`toPosting`)의 회귀 테스트를 `test/test-sources.mjs`에 추가.
