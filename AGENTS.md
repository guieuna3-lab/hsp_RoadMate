# 로드메이트(RoadMate) 개발 가이드

이 문서는 [로드메이트 저장소](https://github.com/guieuna3-lab/hsp_RoadMate) 전체에 적용한다. 새 작업을 시작할 때 현재 브랜치의 파일과 아래 구현 현황을 먼저 대조한다.

## 서비스 목적과 담당 범위

프로젝트명과 팀명은 **청사진(Blueprint)**, 서비스명은 **로드메이트(RoadMate)**다. 한성대학교 e-Advisor 공모전 출품용 모바일 우선 반응형 웹 서비스다. 상상력인재학부 신입생과 재학생이 개인적인 인맥 없이도 선배의 교과·비교과 경험을 참고해 대학생활 4년을 학기별로 설계하도록 돕는다.

팀은 기획, 디자인·데이터, 프론트엔드, 백엔드 각 1명으로 구성된다. 사용자는 와이어프레임 고도화와 프론트엔드 전체 개발을 담당한다. AI는 이 범위에서 작업하며 백엔드 팀원의 작업 영역은 수정하지 않는다.

## 현재 저장소와 구현 상태

2026-12-24 기준으로 `frontend/`에 로그인 없이 실행되는 시연용 웹 앱이 있다. npm 명령은 이 디렉터리에서 실행한다.

```text
hsp_RoadMate/
├── AGENTS.md, README.md
├── .editorconfig, .gitattributes, .gitignore
└── frontend/
    ├── README.md, .nvmrc, package.json, package-lock.json
    ├── index.html, vite.config.ts, tsconfig.json
    ├── eslint.config.js, .prettierrc.json, .prettierignore
    ├── src/
    │   ├── main.tsx, App.tsx, usePlan.ts, styles.css
    │   ├── assets/blueprint.svg
    │   ├── components/Layout.tsx
    │   ├── data/
    │   │   ├── timetable.demo.json
    │   │   ├── roadmate.ts
    │   │   └── plan.ts
    │   └── pages/
    │       ├── Welcome.tsx, Onboarding.tsx
    │       ├── Roadmap.tsx, Seniors.tsx, Timetable.tsx
    │       └── Student.tsx
    └── tests/
        ├── data.test.ts
        └── plan.test.ts
```

**핵심 흐름**은 시작하기 → 학년·학기 확인 → 트랙 직접 선택 또는 관심 분야 추천 → 내 로드맵 생성이다. 두 경로 모두 완료 후 `/roadmap`으로 이동한다. 선배 탐색은 선택 사항이다.

| 화면과 경로 | 현재 동작과 시연 한계 |
| --- | --- |
| 시작 `/` · 온보딩 `/start` | 청사진 일러스트를 표시한다. 학생은 1학년 2학기로 고정된다. 단과대 필터·검색으로 지식정보문화와 빅데이터 두 트랙을 선택하고 순서를 바꿀 수 있다. 관심 키워드는 최대 3개이며 고른 키워드에 따라 추천 이유가 달라진다. 추천 조합은 고정이다. |
| 내 로드맵 `/roadmap` | 8학기 조회, 학년 필터, 학기별 학점과 트랙별 이수 현황을 제공한다. 선배에게서 가져온 과목은 삭제할 수 있다. 초기 계획 4과목은 삭제할 수 없다. |
| 선배 탐색 `/seniors` | 가상 선배 3명의 진로·수업·활동 요약을 보여준다. 각 사례에서 2학년 1학기 시간표로 이동한다. |
| 시간표 `/timetable` | 내 시간표는 8학기 전환이 가능하며 첫 표시 학기는 2학년 1학기다. 주간 그리드, 과목별 색상과 수업 상세를 제공한다. 선배 시간표에서 과목을 하나씩 가져오며 중복 추가를 막는다. |
| 이수 관리 `/credits` | 전공기초 2과목을 1학년 1·2학기에 등록·변경·해제한다. 이수 기록만 합산한다. 전공필수·선택 이수량은 현재 0으로 고정돼 있다. |
| 내 정보 `/profile` | 시연 학적과 트랙 순서를 확인하고 온보딩으로 돌아가 트랙을 다시 선택한다. |

기존 화면 점검에서 320 × 568px의 추천 결과로 넘어갈 때 상단이 일부 가려졌고, 로드맵의 ‘시간표 보기’ 링크 높이는 43.5px이었다. 해당 화면을 수정할 때 다시 확인한다.

## 작업 시작과 Git 협업

1. 저장소 루트에서 `git status -sb`와 `git branch --show-current`로 브랜치와 기존 변경을 확인한다. 기존 작업을 임의로 삭제하거나 초기화하지 않는다.
2. `main`에서 직접 작업하지 않는다. 작업에 맞는 브랜치를 사용하고 필요하면 `feat/onboarding`, `fix/timetable-layout`, `docs/project-guide`처럼 목적별로 만든다.
3. 기존 구조와 코드를 읽고 요청한 범위만 수정한다. `frontend/`가 이미 있으면 재생성하지 않는다. 소스가 보이지 않으면 브랜치와 경로를 먼저 확인한다.
4. 커밋할 때는 Conventional Commits를 따른다. 예를 들어 `feat(roadmap): 학기별 계획 학점 표시`처럼 작성한다. 사용자의 명시적인 요청 없이 원격 push 또는 merge를 하지 않는다.

## 설치 버전과 검증 방법

| 영역 | 2026-12-24에 확인한 버전 |
| --- | --- |
| 검증 환경 | Node.js 24.24.0 LTS, npm 11.21.3 |
| 앱 | React·React DOM 19.3.1, React Router 7.18.8 |
| 타입·빌드 | TypeScript 6.0.3, Vite 8.4.6, @vitejs/plugin-react 6.4.0 |
| 스타일·아이콘 | Tailwind CSS·@tailwindcss/vite 4.3.5, lucide-react 1.96.0, @fontsource-variable/noto-sans-kr 5.3.2 |
| 품질·테스트 | ESLint 10.17.0, typescript-eslint 8.77.0, Prettier 3.10.3, Vitest 5.1.2 |

팀의 개발 기준은 `frontend/.nvmrc`의 Node.js 24다. [package.json](frontend/package.json)에서 지원 범위와 스크립트를 확인하고 [잠금 파일](frontend/package-lock.json)과 `npm.cmd ls --depth=0`으로 실제 설치 버전을 대조한다. 기존 패키지를 우선 활용하고 불필요한 라이브러리는 추가하지 않는다.

- Windows PowerShell에서 저장소 루트 기준으로 `Set-Location .\frontend`를 실행한다. `node -v`, `npm.cmd -v`로 환경을 확인하고 최초 설치 시 `npm.cmd ci`, 서버 시작 시 `npm.cmd run dev`를 실행한다. [프론트엔드 실행·시연 안내](frontend/README.md)를 참고한다.
- 작업 후 `frontend/`에서 관련 테스트와 빌드를 검증한다. `npm.cmd run check`는 Prettier 검사 → ESLint → Vitest → 빌드 순으로 실행한다. 빌드에는 `tsc --noEmit`과 `vite build`가 포함된다. 개별 명령은 `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run build`다.
- UI 변경은 실제 브라우저에서 320px 너비와 390 × 844px 기준으로 확인한다. 가로 넘침, 텍스트 잘림, 하단 탭에 가려지는 콘텐츠, 콘솔 오류를 점검한다.
- 실행한 검사, 실패 원인, 미검증 범위를 구분해 한국어로 보고한다.

## 향후 개발 계획과 미확정 사항

아래 항목은 아직 구현되지 않았거나 시연 범위에 한정돼 있다. 실제 작업 범위와 순서는 사용자의 요청에 따른다.

- **온보딩·내 정보** — 학년·학기 직접 설정, 트랙 선택 범위와 추천 조합 확장.
- **로드맵·선배 탐색** — 학기별 과목 직접 추가·삭제, 비교과 관리, 선배의 전체 학기 상세, 원하는 과목·활동 일괄 가져오기, 미개설 표시와 실제·가상 사례 구분. Figma 시연안은 여러 학기를 가져올 때 가장 이른 학기를 먼저 열고 비교과는 로드맵에만 표시한다.
- **이수 관리** — 학사 기준의 별도 데이터화, 이수 가능 과목 확대, 전공기초·필수·선택별 집계와 선이수 조건 안내.
- **연동과 확장** — 백엔드 API와 회원가입·로그인은 추후 연동한다. 시간 중복 감지는 확장 후보이며 AI 비교 분석과 PDF 추출은 후순위다.
- **팀 협의 필요** — 실제 학사 기준과 적용 학년도, 트랙 간 중복 학점 인정, 학기별 개설·분반 식별자, 수업 시간 형식, API 요청·응답과 인증 방식은 팀 합의 후 반영한다.

## 데이터와 구현 원칙

- **시연 데이터** — `src/data/timetable.demo.json`에는 8학기, 40과목, 학기별 배치 47개, 가상 선배 3명이 있다. 교과목과 수업 요일·시간은 시연용임을 알리고 실제 개설 정보와 구분한다. 온보딩 선택지와 선배 요약 일부는 아직 페이지에 있다.
- **과목 식별** — `roadmate.ts`에서 과목 고유 ID인 `courseId`로 조회하고 `placement.id`로 학기별 배치를 구분한다. 학수번호가 같은 과목도 있으므로 중복 판정에는 `courseId`를 사용한다. 실제 데이터 연동 전 `verifyCode` 항목을 확인한다.
- **공유 상태** — `App.tsx`에서 한 번 호출하는 `usePlan()`을 통해 로드맵·시간표·이수 관리가 같은 상태를 참조한다. 트랙 순서·표시 학기·배치 ID를 `sessionStorage`의 `roadmate:demo:v1`에 저장한다. 저장소 사용이 어려울 때는 메모리에서 동작한다.
- **학점 계산** — `plan.ts`의 배치 교체와 학점 합산 로직을 재사용한다. 여러 요일에 수업이 있어도 과목당 한 번만 계산한다. 이수 합계에는 `slotType`이 `record`인 배치만 포함하고 수강 예정 과목은 제외한다.
- **학사 기준** — 시연 기준은 트랙별 전공기초 3학점, 전공필수 15학점, 전공선택 21학점으로 총 39학점이다. 현재 `Student.tsx`에 수치가 들어 있다. 이후 학사 기준과 선이수 규칙은 화면 및 시연 데이터와 분리해 관리하고 화면에 수치를 추가로 하드코딩하지 않는다.
- **코드 구조** — 비즈니스 로직과 UI를 분리한다. TypeScript `strict`를 유지하고 타입을 명확히 정의한다. `@/`는 `frontend/src/`를 가리킨다. `any`와 과도한 추상화를 피한다.
- **API 연동** — 시연 데이터와 실제 응답의 출처를 구분한다. 응답을 화면에서 직접 가공하지 않고 데이터 처리 코드에서 공통 모델로 변환한다. 로딩, 빈 데이터, 오류 상태를 고려한다.

## Figma MCP와 디자인 시스템

점검 시 Figma MCP로 [로드메이트 디자인 파일](https://www.figma.com/design/vPxYj4eGU6bkTiYjGjE72t/)의 두 페이지에 접근했다. 새 세션에서는 연결과 파일 접근 권한을 다시 확인한다.

1. 화면 구현 전에 [01 모바일 와이어프레임](https://www.figma.com/design/vPxYj4eGU6bkTiYjGjE72t/?node-id=0-1)에서 관련 프레임을 찾는다. `ON`은 온보딩, `SN`은 선배 탐색, `RM`은 로드맵·이수 관리·내 정보, `TT`는 시간표다.
2. 대상 프레임의 디자인 컨텍스트와 화면 캡처를 확인한다. 여백, 글자 위계, 상태별 표현, 프로토타입 이동 경로를 [02 디자인 시스템](https://www.figma.com/design/vPxYj4eGU6bkTiYjGjE72t/?node-id=2-2)과 기존 구현에 대조한다.
3. `components/Layout.tsx`의 `Layout`·`Header`, `styles.css`의 `@theme` 토큰과 `.primary`, `.panel`, `.choice`, `.pill`을 우선 사용한다. 반복되는 UI는 공통 컴포넌트로 분리한다.
4. MCP 접근이 어려우면 기존 코드와 제공된 디자인 자료를 기준으로 작업하고 확인하지 못한 부분을 알린다. 사용자 요청 없이 Figma 원본을 변경하지 않는다.

## UI·UX 원칙

- 한국어 UI와 Noto Sans KR을 사용한다. 토스와 iOS의 간결한 정보 위계, 충분한 여백, 절제된 인터랙션을 참고한다. 과도한 그림자와 장식을 피한다.
- 390 × 844px을 디자인 기준으로 삼고 너비 320px 이상에서 반응형으로 동작하게 한다. 터치 영역은 최소 44 × 44px을 확보한다.
- 주요 화면 하단에 **내 로드맵 / 선배 탐색 / 시간표 / 이수 관리 / 내 정보** 순서로 내비게이션을 고정한다. 모바일 Safe Area와 탭 높이만큼 본문 하단 여백을 확보한다.
- 첫 화면의 청사진 일러스트 `assets/blueprint.svg`를 유지한다. 아이콘은 이모지 대신 Lucide React를 사용한다.

| 디자인 토큰 | 색상 |
| --- | --- |
| Primary | `#1862EC` |
| Background | `#F3F5F9` |
| Surface | `#FFFFFF` |
| Main Text | `#182332` |
| Secondary Text | `#475569` |
| Muted Text | `#637185` |
| Divider | `#E6EAF0` |

## 이 문서의 갱신 기준

- 폴더 구조, 도구 버전, 실행 위치·명령, 기능 상태 또는 팀의 결정이 바뀌면 해당 변경과 함께 이 문서를 갱신한다.
- 구조는 실제로 존재하는 주요 경로와 역할만 기록한다. 초기 점검 기록은 새로 확인한 상태와 기준일로 교체한다. 로컬 전용 경로, 설치 산출물, 빌드 결과물은 트리에 넣지 않는다.
- 기능을 구현하면 완료된 범위를 ‘현재 저장소와 구현 상태’에 옮기고 남은 작업은 ‘향후 개발 계획과 미확정 사항’에 둔다. 부분 구현과 검증 여부를 명시하고 Figma 화면만 있는 기능은 계획으로 유지한다.
