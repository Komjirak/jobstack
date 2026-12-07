# 프로필 스키마 v2

`$_JS_STATE/profiles/default.yaml`의 단일 계약. auto·strategy·resume·apply가 이 파일을 쓰고, 나머지 스킬이 읽는다. 경험 카드는 별도 파일(`profiles/experiences.yaml`, 스키마는 experience-bank 스킬)이다.

## 원칙

- **사실만 기록한다.** 사용자가 말했거나 제출 문서에서 확인한 값만 넣는다. 미확인 값은 `[확인 필요]` placeholder (guardrails §1).
- **덮어쓰지 않고 병합한다.** 프로필을 갱신할 때는 기존 파일을 먼저 읽고, 이번에 확인된 필드만 바꾼다. 모르는 필드는 그대로 둔다.
- **v1 호환.** `schema_version`이 없으면 v1이다. 읽을 때 아래 "v1 읽기 규칙"으로 해석하고, 쓸 때 v2로 올린다.

## 형식

```yaml
schema_version: 2
name: 홍길동
contact:
  email: "[이메일 입력 필요]"
  phone: "[연락처 입력 필요]"
  links: []                      # 깃허브·포트폴리오·링크드인 URL

career_track: experienced         # new | semi_experienced | experienced
positioning: null                 # 예: 중고신입 (산술 파생 필드)
positioning_basis: null           # 파생 근거 — positioning 이 있으면 필수
total_experience_months: 62       # 기재된 기간의 합산 (산술 파생)

education:
  - school: OO대학교
    major: 경영학
    degree: 학사
    graduation: 2021-02
    gpa: null                     # 문서에 있을 때만 (예: "3.8/4.5")

projects: []                      # 경력 외 프로젝트 — {name, role, period, highlights[]}
military: null                    # 병역 — 문서에 적혀 있을 때만 원문 그대로. 해당 여부를 추측하지 않는다

experience:                       # 최신순
  - company: XX커머스
    role: 프로덕트 매니저
    period: 2022.03-현재
    type: full_time               # full_time | contract | internship | freelance
    highlights:
      - 결제 전환율 개선 실험 12건 운영

certifications: []
language: []

skills:                           # 직군과 무관한 3분류
  domain: [커머스, 결제]          # 업무 도메인·산업 지식
  hard: [SQL, A/B 테스트 설계]    # 검증 가능한 직무 역량
  tools: [Amplitude, Figma, Jira]

target:
  roles: [프로덕트 매니저]         # 목표 직무 (복수 가능)
  role_keywords:                  # 공고 검색 키워드 — 채널마다 표기가 달라 한/영 변형을 함께 둔다
    ko: [프로덕트 매니저, 서비스 기획, PO]
    en: [Product Manager, Product Owner, PM]
  industries: [커머스, 핀테크]
  company_types: [스타트업, 빅테크] # 대기업 | 빅테크 | 스타트업 | 공기업 | 외국계
  locations: [seoul, gyeonggi]    # collect-jobs --location 값과 동일 어휘
  salary_min: null                # 만원 단위, 미정이면 null
  timeline: 2027년 상반기
  watch_companies: [naver, kakao, toss]  # 채용페이지 모니터링 대상 (collect-jobs 채널명)

dealbreakers: []                  # 지원 제외 조건. 예: "지방 상주", "계약직", "교대 근무"
strengths: []                     # 사용자가 직접 말한 강점
updated_at: 2026-12-07            # KST
```

## 필드 사용처

| 필드 | 쓰는 곳 |
|---|---|
| `target.role_keywords` | job-search·apply가 `collect-jobs.mjs --keywords`로 그대로 전달 |
| `target.locations` | 수집기 `--location` (쉼표로 여러 개) |
| `career_track` | 수집기 `--career` — `new` → `entry`, `semi_experienced` → 옵션 생략(신입·경력 공고 모두), `experienced` → `experienced` |
| `target.watch_companies` | `collect-jobs.mjs watch --sources` |
| `dealbreakers` | 매칭 단계에서 위반 공고를 점수 산출 전에 제외 (`docs/matching-rubric.md`) |
| `skills`, `experience`, `certifications`, `language` | 매칭 근거, 이력서 작성의 사실 창고 |

## v1 읽기 규칙

| v1 형태 | v2 해석 |
|---|---|
| `personal.name`, `personal.email`, `personal.phone`, `personal.github` | `name`, `contact.email`, `contact.phone`, `contact.links` |
| `target.role` (문자열) | `target.roles: [값]` |
| `target.preferred_companies` | 채널명으로 확인되는 값만 `target.watch_companies`, 나머지는 그대로 보존 |
| `target.preferred_domains` | `target.industries` |
| `skills.languages` / `frameworks` / `databases` / `infra` | `skills.hard` |
| `skills.tools` | `skills.tools` |
| `education`가 단일 객체 | 원소 1개인 목록 |
| `personal.military` | `military` |
| `gaps` 등 v2에 없는 키 | 삭제하지 않고 보존 |

`target.role_keywords`와 `dealbreakers`는 v1에 없으므로 비어 있으면 1회 질문해 채운다.
