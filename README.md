# jobstack

**한국 취업 통합 엑셀러레이터** — Claude Code 스킬 시스템

4년간 60건+ 자소서 첨삭에서 검증된 방법론을 AI 코칭으로 제공합니다.
기업분석부터 이력서, 자소서, 모의면접까지 취업 준비 전 과정을 통합 지원합니다.

---

## 핵심 철학

> **자소서는 일기장이 아니라 메뉴판이다.** 하소연이 아니라, 면접관이 맛보고 싶어하는 것을 차려놓아야 한다.

- **"결이요" 프레임워크** — 결론(5초) → 이유(수치) → 요청(비전)
- **미끼 전략** — 면접관이 물어보고 싶어할 포인트를 자소서에 배치하고 답변 준비
- **"이미 팀원처럼"** — 지원 팀의 제품/리뷰/업데이트를 분석하여 팀원처럼 대화
- **"바로 써보고 싶은 사람"** — 학생이 아닌, 당장 투입 가능한 실무자로 포지셔닝

---

## 전체 워크플로우

```mermaid
flowchart TB
    Start(["/auto 실행"]):::start --> Scan["파일 스캔<br/>이력서/자소서/채용공고/포트폴리오"]:::scan

    Scan --> |"파일 없음"| Strategy["/strategy<br/>취업전략 수립"]:::tier1
    Scan --> |"이력서 감지"| Resume["/resume<br/>이력서 첨삭"]:::tier3
    Scan --> |"자소서 감지"| CoverLetter["/cover_letter<br/>자소서 첨삭"]:::tier3
    Scan --> |"채용공고 감지"| CompanyResearch["/company_research<br/>기업분석"]:::tier2
    Scan --> |"포트폴리오 감지"| Portfolio["/portfolio<br/>포트폴리오 리뷰"]:::tier2

    Strategy --> |"프로필 생성"| Profile[(프로필)]
    Profile --> CompanyResearch
    Profile --> JobSearch["/job_search<br/>채용정보 탐색"]:::tier2
    Profile --> NCS["NCS 역량 매핑<br/>(공기업: /cover_letter 보강)"]:::tier2

    CompanyResearch --> Resume
    CompanyResearch --> CoverLetter
    CompanyResearch --> Salary["/salary<br/>연봉 분석"]:::tier2

    NCS --> CoverLetter
    Resume --> Review["/review<br/>통합 서류 리뷰"]:::tier4
    CoverLetter --> Review
    Portfolio --> Review

    Review --> |"서류 통과"| MockInterview["/mock_interview<br/>모의면접"]:::tier4
    Review --> Tracker["/track · /myapps<br/>지원 현황 관리"]:::tier1

    MockInterview --> |"인성면접"| MI1["인성면접<br/>시뮬레이션"]
    MockInterview --> |"PT면접"| MI2["PT면접<br/>연습"]
    MockInterview --> |"토론면접"| MI3["토론면접<br/>시뮬레이션"]
    MockInterview --> |"기술면접"| MI4["기술면접"]
    MockInterview --> |"AI면접"| MI5["AI면접<br/>대비"]

    MI1 & MI2 & MI3 & MI4 & MI5 --> Retro["/retro<br/>회고/개선"]:::retro
    Retro -.-> |"피드백 반영"| Strategy

    classDef start fill:#4CAF50,color:#fff,stroke:#388E3C
    classDef scan fill:#2196F3,color:#fff,stroke:#1976D2
    classDef tier1 fill:#E8F5E9,stroke:#4CAF50
    classDef tier2 fill:#E3F2FD,stroke:#2196F3
    classDef tier3 fill:#FFF3E0,stroke:#FF9800
    classDef tier4 fill:#F3E5F5,stroke:#9C27B0
    classDef retro fill:#FBE9E7,stroke:#F44336
```

## 단계별 가이드

```mermaid
graph LR
    A["1단계<br/>전략 수립<br/>/strategy"]:::s1 --> B["2단계<br/>기업분석<br/>/company_research"]:::s2
    B --> C["3단계<br/>서류 작성<br/>/resume<br/>/cover_letter"]:::s3
    C --> D["4단계<br/>통합 리뷰<br/>/review"]:::s4
    D --> E["5단계<br/>면접 준비<br/>/mock_interview"]:::s5
    E --> F["6단계<br/>지원/추적<br/>/track · /myapps"]:::s6
    F --> G["7단계<br/>회고/개선<br/>/retro"]:::s7
    G -.-> |"피드백 루프"| A

    classDef s1 fill:#E8F5E9,stroke:#4CAF50
    classDef s2 fill:#E3F2FD,stroke:#2196F3
    classDef s3 fill:#FFF3E0,stroke:#FF9800
    classDef s4 fill:#FCE4EC,stroke:#E91E63
    classDef s5 fill:#F3E5F5,stroke:#9C27B0
    classDef s6 fill:#E0F7FA,stroke:#00BCD4
    classDef s7 fill:#FBE9E7,stroke:#F44336
```

---

## 설치

```bash
git clone https://github.com/Komjirak/jobstack.git
cd jobstack
./install.sh
```

설치 후 Claude Code에서 `/auto`를 입력하면 자동으로 시작됩니다.

---

## 결과물 뷰어

모든 스킬의 결과물은 Markdown으로 저장됩니다. 내장 뷰어로 브라우저에서 보기 좋게 확인할 수 있습니다:

```bash
jobstack-view 자소서-첨삭결과.md    # 브라우저에서 열기
jobstack-view 기업분석-삼성전자.md  # 스타일링된 HTML로 변환
```

- Noto Sans KR 한국어 최적화 타이포그래피
- 다크모드 자동 지원
- 테이블, 코드블록, 인용문 등 완벽 렌더링
- **"PDF 저장" 버튼**으로 즉시 PDF 변환 (브라우저 인쇄 기능)
- 모바일 반응형 지원

---

## 지원 파이프라인 — `/apply`

"나한테 맞는 공고 찾아서 이력서까지 써줘" 한 마디로 **나 분석 → 공고 발굴 → 맞춤 이력서** 세 단계를 이어서 진행합니다. 단계마다 역할이 다른 서브에이전트가 병렬로 일하고, 단계 사이에는 반드시 사용자 확인을 거칩니다.

### 빠른 시작

1. 이력서·경력기술서·포트폴리오 파일(PDF·DOCX·Markdown)이 있는 폴더에서 Claude Code를 엽니다. 파일이 없으면 최근 경력과 목표 직무를 몇 줄로 적어도 됩니다.
2. `/apply`를 입력합니다.
3. 세 번의 확인에 답합니다.

| 확인 | 묻는 것 | 답한 뒤 일어나는 일 |
|---|---|---|
| ① 프로필·검색 계획 | 목표 직무와 검색 키워드, 지역·산업, 지원 제외 조건, 지켜볼 기업, 이력서의 공백 기간 | 프로필 저장, 공고 수집 시작 |
| ② 공고 선택 | 점수순 추천 목록에서 이력서를 만들 공고 (최대 3건 권장) | 선택한 공고마다 이력서 작성·검수 |
| ③ 최종본 | 이력서 본문, 키워드 반영률, `[확인 필요]` 항목 | `.docx` 파일 출력 |

중간에 "여기서 마치기"를 고르면 그때까지의 프로필·추천 목록만 저장하고 끝납니다. 공고 탐색만 필요하면 `/job_search`, 이력서 첨삭만 필요하면 `/resume`을 쓰세요.

### 멀티에이전트 구조

오케스트레이터(`apply/SKILL.md`)는 직접 분석하거나 쓰지 않습니다. 에이전트에게 지시서와 입력·출력 파일 경로를 넘기고, 결과 파일을 합쳐 사용자에게 확인받습니다. 에이전트끼리는 대화가 아니라 **파일로만** 주고받습니다.

```mermaid
flowchart TB
    User(["사용자<br/>이력서 · 포트폴리오"]):::user --> Orc["오케스트레이터<br/>apply/SKILL.md"]:::orc

    subgraph S1["1단계 · 나 분석 (병렬)"]
      direction LR
      PF["사실 추출<br/>profiler-facts"]:::agent
      PE["경험 카드<br/>profiler-experience"]:::agent
      PM["시장 조사<br/>profiler-market"]:::agent
    end

    subgraph S2["2단계 · 공고 발굴"]
      direction LR
      COL["다채널 수집기<br/>collect-jobs.mjs"]:::tool
      SW["웹 검색 채널<br/>scout-web"]:::agent
      MT["매처 ×최대 4<br/>matcher<br/>8건씩 본문 확보 · 채점"]:::agent
      COL --> MT
      SW --> MT
    end

    subgraph S3["3단계 · 맞춤 이력서 (공고마다 병렬)"]
      direction LR
      TL["테일러<br/>tailor"]:::agent --> VF["검수<br/>verifier"]:::agent
      VF -.->|"fail이면 1회 재작업"| TL
    end

    Orc --> S1
    S1 --> C1{{"확인 ①<br/>프로필 · 검색 계획"}}:::gate
    C1 --> S2
    S2 --> C2{{"확인 ②<br/>공고 선택"}}:::gate
    C2 --> S3
    S3 --> C3{{"확인 ③<br/>최종본"}}:::gate
    C3 --> Out(["이력서 .docx"]):::user

    classDef user fill:#4CAF50,color:#fff,stroke:#388E3C
    classDef orc fill:#37474F,color:#fff,stroke:#263238
    classDef agent fill:#E3F2FD,stroke:#1976D2
    classDef tool fill:#FFF3E0,stroke:#FF9800
    classDef gate fill:#FCE4EC,stroke:#E91E63
```

| 에이전트 | 지시서 (`apply/agents/`) | 하는 일 | 하지 않는 일 |
|---|---|---|---|
| 사실 추출 | `profiler-facts.md` | 문서에서 경력·학력·역량을 읽어 프로필 v2 초안 작성, 문서 내 불일치·공백 기간 기록 | 빈 값을 추측으로 채우기 |
| 경험 카드 | `profiler-experience.md` | 경력을 문제·역할·행동·변화·수치 단계의 카드로 분해, 비어 있는 단계 표시 | 문서에 없는 수치 만들기 |
| 시장 조사 | `profiler-market.md` | 목표 직무의 직함 변형(한/영)과 요구 역량 조사, 검색 키워드 제안 | 개인 정보를 검색어에 넣기 |
| 웹 검색 채널 | `scout-web.md` | 수집기가 못 여는 채널(잡플래닛·쿠팡 등)에서 공고 탐색 | 열지 못한 페이지를 공고로 취급하기 (`unverified`로 분리) |
| 매처 | `matcher.md` | 공고 본문 확보, 지원 제외 조건 확인, 요건별 근거 채점 | 본문 없이 제목만으로 점수 매기기 |
| 테일러 | `tailor.md` | 공고에 맞춘 이력서와 문장별 근거표 작성 | 근거 없는 문장 쓰기, 키워드 나열 |
| 검수 | `verifier.md` | 이력서 문장을 사실 근거와 대조, 키워드 반영률·형식 점검 | 테일러의 작성 의도 참고 (파일만 보고 독립 판정) |

### 실행 순서와 파일 흐름

```mermaid
sequenceDiagram
    autonumber
    actor U as 사용자
    participant O as 오케스트레이터
    participant P as 프로파일러 ×3
    participant C as 수집기 · 웹 검색
    participant M as 매처 ×N
    participant T as 테일러
    participant V as 검수

    U->>O: /apply + 이력서 파일
    O->>P: inputs/
    P-->>O: profile.draft.yaml · experience.draft.yaml · market.md
    O->>U: 프로필 요약 카드
    U-->>O: 확인 ① (직무 · 지역 · 제외 조건)
    Note over O: profiles/default.yaml 저장<br/>search-plan.yaml 작성
    O->>C: 키워드 · 지역 · 경력 조건
    C-->>O: postings.json · web-postings.json
    O->>M: matches/batch-N.input.json (8건씩)
    M-->>O: matches/batch-N.yaml · packages/{slug}/jd.md
    O->>U: shortlist.md (점수 · 근거 · 링크)
    U-->>O: 확인 ② (공고 선택)
    O->>U: 경험 보강 질문 (최대 6개)
    O->>T: jd.md · 매칭 결과 · 프로필 · 경험 카드
    T-->>V: resume.md · claims.yaml
    V-->>O: review.md (pass / fail)
    O->>U: 이력서 · 반영률 · 검수 요약
    U-->>O: 확인 ③
    O->>U: .docx
```

### 산출물

실행할 때마다 `~/.jobstack/pipeline/<YYYYMMDD-HHMMSS>/`에 단계별 파일이 남습니다. 중간에 멈춰도 여기까지의 결과는 그대로 있습니다.

| 파일 | 만든 주체 | 내용 |
|---|---|---|
| `inputs/` | 오케스트레이터 | 제출 문서 사본·추출 텍스트 |
| `profile.draft.yaml` | 사실 추출 | 프로필 초안 + 불일치·공백 메모 |
| `experience.draft.yaml` | 경험 카드 | 경험 카드 후보, 빈 단계 목록 |
| `market.md` | 시장 조사 | 직함 변형·요구 역량·키워드 제안 |
| `search-plan.yaml` | 오케스트레이터 | 확정된 키워드·채널·필터·제외 조건 |
| `postings.json`, `web-postings.json` | 수집기, 웹 검색 | 표준 형식 공고 목록 |
| `matches/batch-N.yaml` | 매처 | 공고별 점수·요건별 판정·근거 |
| `shortlist.md` | 오케스트레이터 | 사용자에게 보인 추천 목록 |
| `packages/<slug>/jd.md` | 매처 | 공고 본문 |
| `packages/<slug>/resume.md`, `claims.yaml` | 테일러 | 맞춤 이력서, 문장 ↔ 근거 대응표 |
| `packages/<slug>/review.md` | 검수 | 사실·키워드·형식 검수 결과 |

오래 남는 상태는 따로 저장됩니다.

| 위치 | 내용 |
|---|---|
| `~/.jobstack/profiles/default.yaml` | 확정 프로필 ([스키마 v2](docs/profile-schema.md)) — 다른 스킬도 이 파일을 읽습니다 |
| `~/.jobstack/profiles/experiences.yaml` | 경험 카드 |
| `~/.jobstack/job-cache/<slug>.yaml` | 점수가 난 공고 북마크 — `/resume`이 이어받습니다 |
| `~/.jobstack/job-cache/seen.json` | `watch`가 이미 본 공고 기록 |

### 매칭 점수 읽는 법

기준 전문은 [`docs/matching-rubric.md`](docs/matching-rubric.md)에 있습니다.

- **채점 전 관문** — 본문이 없으면 채점하지 않고(`insufficient`), 마감됐으면 뺍니다(`closed`). 지원 제외 조건과 충돌이 분명하면 `excluded`, 불분명하면 `needs_confirm`으로 따로 보입니다.
- **배점 100점** — 필수 요건 40 · 우대 요건 20 · 경력 수준 20 · 도메인/기업 유형 10 · 근무 조건 10.
- **등급** — 🟢 80점 이상 · 🟡 60~79점 · 🔴 59점 이하.
- **근거 인용** — 충족으로 센 요건마다 프로필 필드나 경험 카드 ID가 붙습니다. 근거를 대지 못한 요건은 미충족입니다.
- **점수가 말하지 않는 것** — 점수는 "공고 요건을 얼마나 충족하는가"만 봅니다. 경력에 비해 자리가 작은지(과잉 스펙)는 반영하지 않으므로, 시니어 경력자는 점수와 함께 공고의 직급·책임 범위를 직접 확인하세요.

### 사실 무결성

- 이력서의 모든 문장은 프로필·경험 카드·제출 문서의 근거와 짝지어집니다(`claims.yaml`).
- 작성자와 분리된 검수 에이전트가 문장마다 `supported`(근거 일치) / `altered`(근거와 다르게 바뀜) / `unsupported`(근거 없음)를 판정합니다. `fail`이면 한 번 재작업하고, 그래도 남은 항목은 그대로 사용자에게 보입니다.
- 확인되지 않은 값은 `[확인 필요]`로 남습니다. 이 표시가 남은 이력서는 제출용 파일로 변환되지 않고 "초안"으로만 제공됩니다.

### 개인정보

- 프로필·경험 카드·이력서는 모두 **내 컴퓨터의 `~/.jobstack/`에만** 저장됩니다. 저장 위치를 바꾸려면 `JOBSTACK_STATE_DIR` 환경변수를 지정하세요.
- 공고 수집과 웹 검색에는 직무·지역 키워드만 보냅니다. 이름·연락처는 검색어에 넣지 않습니다.
- 이 저장소를 포크해 쓸 때 이력서·산출물을 저장소 폴더 안에 두고 커밋하지 않도록 주의하세요.

### 알려진 한계

- **임원·리더급 공고** — CPO·Head of Product 같은 자리는 리멤버·링크드인·헤드헌팅·개별 기업 채용페이지에 주로 올라옵니다. 수집기가 이 채널을 직접 조회하지 못해, 찾은 링크는 "직접 확인 필요"로만 보입니다. 관심 공고의 본문을 붙여 넣으면 그 공고로 3단계를 진행할 수 있습니다.
- **본문 없는 제휴 공고** — 고용24가 전달하는 사람인·잡코리아 제휴 공고는 조건표만 있는 경우가 있어, 원 공고를 열지 못하면 채점하지 않습니다.
- **경력 연수 판독** — 채널이 연수를 주지 않으면 본문의 "N년 이상" 표기에서 읽습니다. "3년~10년 이상까지 다양"처럼 범위를 설명하는 문장은 잘못 읽을 수 있고, 이때는 매처가 본문 기준으로 다시 판단합니다.
- **지원 제외 조건이 넓을 때** — "조직 관리 없는 포지션"처럼 공고에 명시되지 않는 조건은 대부분 "확인 필요"로 분류됩니다.
- **봇 차단 사이트** — 잡플래닛·쿠팡은 자동 조회를 막으므로 우회하지 않고 웹 검색으로만 찾습니다.

## 채용 채널

`bin/collect-jobs.mjs` 하나로 아래 채널을 한 번에 조회해 같은 형식([`docs/posting-schema.md`](docs/posting-schema.md))으로 맞추고, 마감 지난 공고 제외·채널 간 중복 제거까지 끝냅니다.

| 구분 | 채널 (`--sources` 이름) | 비고 |
|------|------|------|
| 공공 통합검색 | 고용24 (`work24`) | 원티드·사람인·잡코리아·인크루트 제휴 공고까지 마감일과 함께 조회. 브라우저 불필요 |
| 채용 포털 | 원티드 (`wanted`), 사람인 (`saramin`), 잡코리아 (`jobkorea`), 점핏 (`jumpit`) | Playwright 필요 — 아래 "준비" 참고 |
| 기업 채용페이지 | 네이버 (`naver`), 카카오 (`kakao`), 라인 (`line`), 우아한형제들 (`woowahan`), 토스 (`toss`), 당근 (`greenhouse`) | 계열사 포함. 브라우저 불필요 |
| 웹 검색 경유 | 잡플래닛, 쿠팡, 그 외 기업 | 자동 조회를 막는 사이트 — 검색으로 찾고 페이지를 실제로 연 공고만 포함 |

채널 묶음: `all`(전부) · `portals`(고용24 + 포털 4곳) · `companies`(기업 채용페이지) · `light`(브라우저 없이 되는 채널).

### 준비

- Node.js 22 (검증한 버전).
- 포털 4곳(원티드·사람인·잡코리아·점핏)을 직접 검색하려면 Playwright를 설치합니다. 설치하지 않아도 나머지 채널은 그대로 동작하고, 해당 채널은 결과에서 "포함되지 않은 채널"로 표시됩니다.

```bash
cd bin && npm install
```

### 명령

```bash
# 검색 — 한/영 직함 변형을 함께 넣습니다
node bin/collect-jobs.mjs search --keywords "프로덕트 매니저,Product Manager,PM,PO" --location seoul,gyeonggi
```

```bash
# 모니터링 — 지난 실행 이후 새로 뜬 공고만
node bin/collect-jobs.mjs watch --sources naver,kakao,toss --keywords "PM,Product Owner"
```

```bash
# 공고 본문(JD) 확보
node bin/collect-jobs.mjs jd "https://careers.kakao.com/jobs/P-14402"
```

```bash
# 지원 채널 목록
node bin/collect-jobs.mjs sources
```

| 옵션 | 설명 |
|---|---|
| `--keywords "a,b"` | 제목·태그에 하나라도 들어 있으면 통과. 영문 3자 이하 약어(PM, PO)는 단어 단위로만 일치 |
| `--sources` | 채널 이름 나열 또는 묶음(`all`, `portals`, `companies`, `light`) |
| `--career entry\|experienced` | 신입/경력 필터. 생략하면 모두 |
| `--location seoul,gyeonggi` | 지역 필터 (쉼표로 여러 개) |
| `--limit 20` | 채널당 최대 건수 |
| `--with-body` | 본문(JD)을 출력에 포함 |
| `--loose` | 제목·태그 키워드 필터 해제 |
| `--out FILE` | 결과를 파일로 저장 |

종료 코드: `0` 정상 · `1` 사용법 오류 · `2` 전 채널 실패. 한 채널이 실패해도 나머지 결과는 그대로 나옵니다.

Greenhouse 채용 보드를 쓰는 다른 기업은 환경변수로 추가할 수 있습니다.

```bash
JOBSTACK_GREENHOUSE_BOARDS="보드토큰:회사명,보드토큰2:회사명2" node bin/collect-jobs.mjs search --keywords "PM" --sources greenhouse
```

새 채널 어댑터는 `bin/sources/<채널>.mjs`에 `meta`·`search`(선택: `ownsUrl`·`detail`)를 작성하고 `bin/sources/index.mjs`에 등록한 뒤 `test/test-sources.mjs`에 회귀 테스트를 추가합니다. 자동 조회를 막는 사이트는 어댑터로 우회하지 않습니다.

---

## 스킬 목록

| 스킬 | 설명 | Tier |
|------|------|------|
| `/auto` | 파일 자동 감지 + 단계별 가이드 (진입점) | 1 |
| `/strategy` | 역량 진단 + 취업전략 + 로드맵 생성 | 1 |
| `tracker/` (CLI 전용) | 지원 현황 추적 + 일정 관리 — 봇에서는 네이티브 `/track`·`/myapps` | 1 |
| `/company_research` | 7가지 키워드 소스 기업분석 + 적합도 스코어링 | 2 |
| `/job_search` | 고용24·포털·주요 기업 채용페이지 통합 탐색 + 새 공고 모니터링 | 2 |
| `ncs/` (CLI 전용) | NCS 역량 매핑 + 경험→역량 변환 — 봇에서는 `/cover_letter`의 공기업 NCS 보강 | 2 |
| `/salary` | 연봉 벤치마크 + 협상 전략 | 2 |
| `/portfolio` | 포트폴리오 최적화 + 임팩트 표현 (GitHub 레포·README) | 2 |
| `/retro` | 면접 회고 + 탈락 원인 분석 + 개선 | 2 |
| `/experience_bank` | 경험 소재 발굴·카드화 (자소서·이력서 소재 은행) | 2 |
| `/resume` | 이력서 작성/첨삭 + ATS 최적화 | 3 |
| `/cover_letter` | 자소서 작성/첨삭 ("결이요" + 5단계 첨삭) | 3 |
| `/career_history` | 경력기술서 작성/첨삭 (경력직·중고신입) | 3 |
| `/scout_profile` | 링크드인/원티드/리멤버 프로필 첨삭 | 3 |
| `/mock_interview` | 모의면접 7가지 모드 (인성/PT/토론/AI역량검사/기술/임원/컬처핏) | 4 |
| `/review` | 이력서↔자소서↔포트폴리오↔프로필 통합 점검 | 4 |
| `/apply` | 멀티에이전트 지원 파이프라인 (나 분석 → 공고 발굴 → 맞춤 이력서 + 검수) | 4 |

> 명령 표기는 Telegram 봇 노출 기준(언더스코어)입니다. 스킬 디렉토리명은 하이픈을
> 유지합니다 (예: `company-research/`, `cover-letter/`, `mock-interview/`, `job-search/`).

---

## 사용 예시

### 초보자: `/auto`로 시작

이력서 파일이 있는 폴더에서 `/auto`를 실행하면:

```
╔══════════════════════════════════════════╗
║  jobstack 취업 준비 현황                   ║
╠══════════════════════════════════════════╣
║  [x] 프로필 — 이력서에서 자동 생성         ║
║  [x] 이력서 — resume.pdf 감지             ║
║  [ ] 이력서 첨삭 ← 추천 다음 단계          ║
║  [ ] 자기소개서                            ║
║  [ ] 모의면접                              ║
╚══════════════════════════════════════════╝
```

### 자소서 첨삭: 5단계 진단

```
자소서 진단 결과
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
① 희망·의지형 종결어미    발견 [5건]  ⚠️
② 감정·감상 과다          발견 [3건]  ⚠️
③ 추상적 성과             발견 [4건]  ⚠️
④ 시간순 나열             발견       ⚠️
⑤ 기업 연구 부족          발견       ⚠️
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
진단 점수: 40/100
```

### 기업 키워드 체크리스트

```
기업 키워드 체크리스트: 삼성전자 - SW엔지니어
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
소스          키워드              반영
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
채용공고      Python              O
채용공고      AWS                 X
CEO 신년사    AI 전환              O
인재상        도전정신             O
최신기사      반도체 투자확대       O
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
반영률: 15/20 (75%) → 목표: 85%+
```

---

## 60건+ 첨삭 인사이트

jobstack은 4년간 60건 이상의 자소서 첨삭에서 추출된 실전 인사이트를 기반으로 합니다.

### 8대 원칙

1. **"바로 써보고 싶은 사람"** — 학습자가 아닌 즉시 투입 가능한 실무자
2. **"과장 없이, 그러나 강하게"** — 거짓 없이 임팩트 있게
3. **"5초 규칙"** — 첫 문장이 승부
4. **"수치가 없으면 성과가 아니다"** — before→after 필수
5. **"자소서는 설득 문서"** — 감정보다 논리
6. **"약점은 인정하되 역량을 보여줘라"**
7. **"기업 연구는 체계적으로"** — 7가지 소스 키워드 체크리스트
8. **"면접까지 일관된 스토리"** — 자소서 미끼 → 면접 답변

### 3가지 어조 전환 공식

| Before | After |
|--------|-------|
| "~하고 싶습니다" | "~하고 있습니다" |
| "흥미를 느꼈습니다" | 구체적 프로젝트/성과 서술 |
| "밤새 공부했습니다" | "XX% 성능 개선 달성" |

자세한 내용은 [ETHOS.md](ETHOS.md)를 참고하세요.

---

## E2E 통합 테스트

실제 샘플 데이터(이력서 + 자소서 + 채용공고)로 전체 8단계 플로우를 돌린 결과입니다.

> **페르소나**: 김민수 (신입 백엔드 개발자, 서울과기대 컴공, 인턴 6개월)
> **목표**: 네이버 서버 플랫폼 개발자

### 전체 플로우 요약

```mermaid
flowchart LR
    subgraph 입력["입력 3건"]
        IN1["이력서_김민수.md"]
        IN2["채용공고_네이버.md"]
        IN3["자소서_네이버.md"]
    end

    S1["/auto<br/>3건 감지<br/>프로필 생성"]
    S2["/strategy<br/>GAP 분석<br/>12주 로드맵"]
    S3["/company_research<br/>키워드 14%<br/>적합도 58점"]
    S4["/resume<br/>ATS 53%<br/>수치화 6건"]
    S5["/cover_letter<br/>38점→결이요<br/>미끼 5개"]
    S6["/review<br/>체크 12/20<br/>질문 32개"]
    S7["/mock_interview<br/>인성 5문<br/>66/100점"]
    S8["/retro<br/>회고+액션플랜"]

    입력 --> S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8
    S8 -.-> |"피드백 루프"| S2

    style S5 fill:#FCE4EC,stroke:#E91E63
    style S7 fill:#F3E5F5,stroke:#9C27B0
```

### 자소서 변환 추적 (Before → After)

**지원동기 원문**:
> "네이버는 대한민국을 대표하는 IT 기업이며...서버 개발에 **흥미를 느꼈고**...네이버에서 더 **성장하고 싶습니다**"

**결이요 적용 후**:
> "플러스테크 인턴 기간에 Redis 캐싱을 적용해 주요 API 응답시간을 **350ms에서 15ms로 단축**한 경험이 있습니다...네이버 **Search Platform이 일 수억 건의 검색 요청을 MSA 기반으로 처리**한다는...네이버 검색 백엔드의 응답 속도와 안정성 개선에 **즉시 기여하겠습니다**"

---

## 아키텍처

[gstack](https://github.com/garrytan/gstack)의 아키텍처를 차용했습니다.

- **Markdown 스킬** — 스킬은 프롬프트(`SKILL.md`)로 동작하고, 공고 수집만 Node 스크립트를 씁니다
- **YAML 프론트매터** — 스킬 메타데이터 정의
- **파일 기반 상태관리** — `~/.jobstack/`에 YAML/JSONL
- **로컬 사용 기록** — 스킬 사용 이벤트가 `~/.jobstack/analytics/`에 로컬 파일로만 기록됩니다 (네트워크 전송 없음, 문서 내용·개인정보 미포함 — [규격](docs/telemetry-events.md))
- **가벼운 의존성** — 설치·대부분의 스킬은 bash만, 공고 수집은 Node.js 22 (포털 직접 검색은 Playwright)
- **스킬 체이닝** — `benefits-from`으로 스킬 간 의존성 정의

```
jobstack/
├── auto/SKILL.md            # 자동 감지 (진입점)
├── strategy/SKILL.md        # 전략 수립
├── apply/
│   ├── SKILL.md             # 지원 파이프라인 오케스트레이터
│   └── agents/*.md          # 서브에이전트 지시서 7종
├── job-search/              # 채용정보 탐색 · 모니터링
├── resume/ · cover-letter/ · mock-interview/ · ...
├── bin/
│   ├── collect-jobs.mjs     # 다채널 공고 수집기 (search · watch · jd · sources)
│   ├── sources/*.mjs        # 채널 어댑터 + 공통 정규화
│   ├── fetch-jobs.mjs       # 브라우저 기반 포털 조회 · 원티드 검증
│   ├── jobstack-config      # 설정 관리
│   └── jobstack-export      # Markdown → .docx
├── docs/
│   ├── profile-schema.md    # 프로필 v2 계약
│   ├── posting-schema.md    # 표준 공고 계약
│   └── matching-rubric.md   # 매칭 채점 기준
├── templates/               # 공유 템플릿 (가드레일 · 보이스 등)
├── test/                    # 회귀 테스트
└── install.sh               # 설치 스크립트
```

---

## 기여하기

기여를 환영합니다! [CONTRIBUTING.md](CONTRIBUTING.md)를 참고하세요.

## 라이선스

[MIT](LICENSE)
