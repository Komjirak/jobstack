# Changelog

## [0.4.0] - 2026-12-07

공고 수집 채널 확장 + 멀티에이전트 지원 파이프라인.

### Added
- **다채널 수집기 `bin/collect-jobs.mjs`** — `search` / `watch`(새 공고만) / `jd`(본문 확보) / `sources`
  - 신규 채널 어댑터 `bin/sources/`: 고용24(원티드·사람인·잡코리아·인크루트 제휴 공고 포함),
    네이버, 카카오, 라인, 우아한형제들, 토스, 당근(Greenhouse — 환경변수로 보드 추가 가능)
  - 기존 Playwright 수집기(원티드·사람인·잡코리아·점핏)는 `legacy` 어댑터로 감싸 같은 형식으로 출력
  - 표준 공고 스키마(`docs/posting-schema.md`): 마감일 ISO 정규화, KST 마감 필터, 채널 간 중복 제거,
    채널별 실패 격리
- **신규 스킬 `apply` (tier 4)** — 오케스트레이터 + 서브에이전트 지시서 7종(`apply/agents/`):
  사실 추출·경험 카드·시장 조사 → 수집·웹 검색·매처 → 테일러·검수. 사용자 확인 3회, 파일 기반 인계
- **계약 문서** — `docs/profile-schema.md`(프로필 v2: 검색 키워드·지원 제외 조건·모니터링 기업, v1 읽기 규칙),
  `docs/matching-rubric.md`(직군 중립 요건 단위 채점, 근거 인용 필수)
- `test/test-sources.mjs` — 수집기·어댑터 회귀 테스트 16건 (네트워크 불필요)

### Changed
- `job-search` v0.6 — 수집기를 기본 경로로, 모니터링 모드, 잡플래닛·쿠팡 등 미지원 채널의 웹 검색 경로,
  매칭 기준을 `matching-rubric.md`로 단일화
- `resume` — 기업 맞춤 모드가 저장된 공고 북마크(`job-cache`)와 경험 카드를 먼저 읽음
- `strategy`·`auto` — 프로필을 v2 스키마로 병합 저장, `/apply` 라우팅 추가
- README 설치 주소를 이 저장소로 정정

### Fixed (파이프라인 리허설 반영)
- 수집기: 여러 지역을 한 번에(`--location seoul,gyeonggi`), 본문의 "N년 이상"으로 경력 조건 보완,
  카카오 공동체 공고 ID(`S-…`) 본문 조회, 네이버·카카오 전량 조회 후 제목 필터, 조건표뿐인 고용24 상세는 `no_body`,
  태그의 `undefined` 제거, 이력 없는 `search`의 `is_new`는 null
- apply: 추천할 공고가 없을 때의 안내, 이력서 작성 전 경험 보강 질문(3-0), 검수자에게 테일러와 같은 근거·키워드 제공,
  placeholder가 남았을 때의 마무리, 묶음 선정 기준, slug·북마크 형식·카드 저장 기준 명시
- 채점 기준: 경력 수준 표, 태도·연수 요건은 요건 수에서 제외, 지원 제외 조건의 `확인 필요` 분류

### Removed
- 끝난 작업의 계획·검토 문서(`docs/plans/`, `claudedocs/`), 클래스 홍보문(`docs/class-listing-final.*`),
  옛 E2E 산출물(`docs/E2E-TEST-REPORT.md`, `docs/e2e-output/`)
- 동작하지 않던 `bin/gen-skill-docs.sh`, `fetch-jobs.mjs`의 프로그래머스 분기(접속 차단으로 미사용)

### Known limits
- 잡플래닛·쿠팡은 자동 조회를 막고 있어 수집기 어댑터가 없다(웹 검색 경유).
- 고용24의 제휴 포털 공고는 상세가 요약뿐이라 자격요건은 원 공고에서 확인해야 한다.

## [0.3.0] - 2026-07-04

tea-agent(헤르메스) 지식 자산 + 2026 채용시장 트렌드 분석 기반 전면 업그레이드.
멀티에이전트 분석 4라운드 → 계획서(`docs/plans/skill-upgrade-plan-2026-07.md`) →
M1 인프라 → M2~M5 스킬 업그레이드 순으로 진행. Council #1(4자 에이전트 투표)로
오너 결정 7건 확정.

### Added
- **신규 스킬 3개**
  - `experience-bank` (tier 2) — 경험 소재 발굴·카드화. `experiences.yaml`에 append,
    resume/cover-letter/mock-interview의 입력 자산
  - `career-history` (tier 3) — 경력기술서 작성/첨삭, 이력서-경력기술서-자소서 역할 구분
  - `scout-profile` (tier 3) — 링크드인/원티드/리멤버 프로필 첨삭
- **공유 인프라 (M1)**
  - `templates/guardrails.md` — 사실 날조·PII 금지, 한계 노출→자료 요청 전환,
    시장 수치 하드코딩 금지, KST 날짜, 금지 표현 (13개 스킬이 프리앰블 직후 Read)
  - `templates/experience-methods.md` — 경험 전환 6단계·수치 폴백 5기준·전환표 등
  - `templates/humanize-check.md` — 치환 테스트 2종·AI풍 신호 진단
  - `templates/three-docs-guide.md` — 3문서 역할 구분 공유 블록
  - `docs/tracker-states.md` — canonical 9상태 모델 (저장=영문 키, 표시=한글 라벨,
    `max_stage` 퍼널 필드, v1 하위호환 정규화)
  - `docs/defense-map-schema.md` + `templates/defense-map-example.yaml` — 문장↔꼬리질문 맵 계약
  - `docs/telemetry-events.md` — 스킬 사용 이벤트 규격 (로컬 파일 한정)
  - `bin/jobstack-export` — pandoc md→docx 변환 (ATS-safe, Noto Sans KR)
  - `test/lint-conventions.sh` — AI 만능 표현·금지 표현·시장 수치 하드코딩 린트

### Changed
- **13개 스킬 P0~P2 업그레이드** (auto v0.2, strategy v0.2, tracker v0.2,
  company-research v0.3, portfolio v0.2, job-search v0.5, ncs v0.2, salary v0.2,
  resume v0.2, cover-letter v0.2, mock-interview v0.2, retro v0.2, review v0.2)
  - 공채 중심 전제 → 수시 중심으로 교정, 중고신입·경력전환 트랙 추가
  - 시장 수치를 본문 하드코딩 대신 WebSearch 동적 확인 규칙으로 전환
  - 사실 날조·PII 가드레일 연결, 공고 미확보 시 점수 산출 게이트
  - 방법론을 templates/ 공유 참조로 단일화 (중복 제거)
- CLAUDE.md tier 표 16개 스킬로 갱신, install.sh·통합 테스트 스킬 목록 확장

## [0.2.0] - 2026-07-03

### Fixed
- 봇↔스킬 경계 드리프트 정리 (딥다이브 C1~C4)
  - `/mock-interview` — AskUserQuestion 자기모순 제거: 면접 답변은 자유서술로 받는다는
    정책과 상충하던 "AskUserQuestion으로 답변을 받습니다" 잔재 지시 3곳 정정
  - 하드코딩 `~/.jobstack` 경로 16곳을 `$_JS_STATE` 표기로 치환
    (auto, company-research, mock-interview, retro, strategy, tracker —
    봇 러너의 `JOBSTACK_STATE_DIR` 강제·`Write(~/*)` deny 정책과 상충 해소)
  - 사용자 노출 추천 명령을 Telegram 언더스코어 표기로 정정
    (`/cover-letter` → `/cover_letter` 등 — 하이픈 표기는 봇에서 탭 불가)
- PR #10 외부 리뷰 반영
  - mock-interview Step 2 잔존 하이픈 표기 정정 (`/company_research`로 통일)
  - README 명령 표기 정합 — 사용자 노출 명령은 언더스코어 표기, 지원 현황은
    봇 네이티브 `/track`·`/myapps`, NCS는 `/cover_letter`의 공기업 NCS 보강으로
    안내. CLI 전용 스킬은 디렉토리 표기(`tracker/`, `ncs/`)로 분리 서술
  - job-search·ncs 스킬 본문 제목 표기 정리 (`# /job_search`, `# ncs`)

### Changed
- 유령 스킬 추천 제거 (운영자 확정 정책)
  - `/tracker` 추천·연동 안내 제거 — 봇 네이티브 `/track`·`/myapps`로 일원화
    (tracker 스킬 자체는 CLI 용도로 잔존)
  - `/ncs` 추천 제거 — `/cover-letter`에 "공기업·공공기관 지원 시 NCS 직업기초능력
    관점 보강" 소절로 흡수

### Added
- `templates/BOT-COMMAND-STYLE.md` — 사용자 노출 추천 명령 표기 규칙 문서화
- `test/test-no-home-paths.sh` — `~/.jobstack` 하드코딩 재발 방지 린트
  (프리앰블의 `${JOBSTACK_STATE_DIR:-$HOME/.jobstack}` 폴백은 예외)
- `test/test-command-style.sh` — 하이픈 명령 표기·봇 미노출 스킬 추천 재발 방지 린트
  (예외: 리포트 버전 스탬프 `jobstack /<skill> v<N>`, 디렉토리/경로 표기,
  표기 규칙 문서 `templates/BOT-COMMAND-STYLE.md` 자체. docs/는 과거 산출물이라 미검사)

## [0.1.1] - 2026-04-07

### Fixed
- `/portfolio` - `allowed-tools`에 `Glob` 누락 수정 (Phase 1 파일 스캔에 필요)

### Changed
- `/retro` - 누적 패턴 분석 기능 추가
  - 이전 회고 3건 이상이면 C) 패턴 분석 옵션 강력 추천
  - `Grep` 기반 교차 분석으로 반복 약점 자동 집계
  - 개선 추세 시각화 추가

## [0.1.0] - 2026-03-29

### Added
- 13개 스킬 초기 릴리스
  - `/auto` - 자동 감지 + 단계별 가이드
  - `/strategy` - 취업전략 수립
  - `/company-research` - 기업분석 (7가지 키워드 소스)
  - `/resume` - 이력서 작성/첨삭
  - `/cover-letter` - 자소서 작성/첨삭 ("결이요" + 5단계 첨삭)
  - `/portfolio` - 포트폴리오 최적화
  - `/mock-interview` - 모의면접 (5가지 모드)
  - `/job-search` - 채용정보 탐색
  - `/ncs` - NCS 역량 매핑
  - `/salary` - 연봉 분석/협상
  - `/tracker` - 지원 현황 관리
  - `/review` - 통합 서류 리뷰
  - `/retro` - 회고/개선
- `install.sh` 원라인 설치
- `bin/jobstack-config` 설정 관리
- `ETHOS.md` 코칭 철학 (4년간 60건+ 첨삭 인사이트)
