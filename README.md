# 고개 들어

> AI가 권한 모니터암·받침대·독서대·의자, 지금 내 목 각도와 책상 높이로 다시 고릅니다.

- **배포 주소:** https://gogaedeureo-pi.vercel.app
- **출처:** [GenRank.com](https://www.genrank.com/ko-kr) API v2 (`2026-10-25` ~ `2026-12-20`, 최근 9주)

## 누가 언제 쓰나요
목이 뻐근해서 AI에게 *"모니터암 추천해 줘"*, *"공부할 때 쓰는 독서대 추천해 줘"*라고 물어본 뒤 **결제하기 직전, 지금 내 책상 앞**에서 엽니다.

## GenRank.com 데이터에서 찾은 빈틈 (최근 9주, 397편 실측)
모니터암·독서대·데스크 정리(받침대)·사무용 모니터·작업용 모니터·사무용 의자·노트북 **7개 질문**의 실제 AI 답변 **397편**을 규칙으로 집계한 결과:
- **AI 1위끼리 같이 사면 호환 불가:** AI가 권한 사무용 모니터 1위(`한성 TFG32Q10P`, 32인치·6.8kg)를 가성비 모니터암 상위권(`NB F80`, 최대 30인치·9kg)에 걸면 **지원 크기 초과 + 내하중 76% 처짐 위험**이 발생합니다.
- **모니터암(66편)·노트북(66편)·작업용 모니터(66편) AI 답 198편 중 `책상 높이` 언급: `0편 / 198편` (0%)**
- **노트북 추천 AI 답 66편 중 `눈높이·거북목` 언급: `0편 / 66편` (0%)**
- **전체 397편 기준:** 책상·좌판 높이 언급 `13편 (3.3%)`, 내하중 여유·처짐(오래 쓰기) 언급 `23편 (5.8%)`, 구체적 각도(N도) 언급 `45편 (11.4%)`, 눈높이·거북목 언급 `58편 (14.7%)`

## 핵심 기능 (첫 화면에서 즉시 동작)
1. **내 책상 세팅 (`#step-setup`):** 모니터/노트북 전환, 화면 크기(10~49인치 직접 입력·빠른 선택), 책상 높이(65~82cm)를 입력하면 표준 화면 상단 높이와 무게가 자동 계산됩니다(직접 수정 가능).
2. **전면 카메라 목 각도 · 경추 하중 측정 (`#step-angle`):** 브라우저 상단 URL 주소창이 눈높이에 오는 바른 0° 자세를 안내하고, MediaPipe `FaceLandmarker`의 얼굴 회전 행렬(Yaw 보정 Pitch)로 고개 숙임 각도와 Hansraj(2014) 경추 하중(`0°=4.5kg`, `15°=12.2kg`, `30°=18.1kg`, `45°=22.2kg`, `60°=27.2kg`)을 브라우저 안에서만 계산합니다(영상 서버 전송 없음). 카메라가 없거나 권한을 거부하면 슬라이더로 즉시 계산합니다.
3. **GenRank API 기반 맞춤 추천 & 다음 행동 (`#step-recommend`):** `data/genrank.json`의 실제 GenRank `topEntities`와 모델별 원문 인용구(`latestResponses`)를 바탕으로 `모니터암 · 받침대 · 독서대 · 의자` 4개 탭을 지원 인치 초과 여부·내하중 75% 여유율·보증 연 환산 비용으로 재정렬합니다. 제품 클릭 시 단면도 SVG가 관절 암·받침대 블록·2단 독서대로 실시간 전환되며(의자는 화면 높이를 바꾸지 않음을 명시), **구매 검색어 복사 · 측정 결과 복사 · 1080×1080 결과 카드 PNG 저장 · 내 책상 저장(`localStorage` 전/후 개선 비교) · 일요일 재측정 캘린더(.ics) 알림**으로 바로 이어집니다.

## 심사 항목별 코드 · 화면 근거
| 항목 | 구현 근거 (파일 · 함수) | 확인 방법 |
| :--- | :--- | :--- |
| GenRank API 데이터 기반 추천 | `src/lib/products.ts` (`getProductsWithGenRank`, `getZeroMentionHighlights`), `data/genrank.json` | 첫 화면 추천 카드별 AI 언급 수·원문 인용구·`GenRank 브랜드 ↗`·`질문 원문 ↗` |
| 카메라 목 각도 · 경추 하중 | `src/components/CameraNeckMeter.tsx`, `src/lib/ergonomics.ts` (`calcCervicalLoadKg`) | 첫 화면 `#step-angle`에서 카메라 측정 또는 슬라이더 조작 |
| 다음 행동 · 재방문 | `src/components/DeskPostureApp.tsx` (`네이버 쇼핑 ↗` 구매 링크, `copyToClipboard`, `downloadResultCardPng`, `handleSaveDesk`, `downloadWeeklyReminderIcs`) | 첫 화면 상단 1위 미리보기 및 제품 카드별 `네이버 쇼핑 ↗`·검색어 복사·PNG 저장·내 책상 저장·일요일 알림 |
| 오류 · 느린 응답 · 빈 결과 안내 | `src/app/error.tsx` (런타임·API 오류 + 다시 불러오기), `src/app/loading.tsx` (3초 지연 안내), `src/app/page.tsx` (SSR 배너), `CameraNeckMeter.tsx` (카메라 권한/미감지/지연), `DeskPostureApp.tsx` (빈 결과) | `/?demo=nocam`, `/?demo=denied`, `/?demo=slow`, `/?demo=api`, `/?demo=empty` |
| 페이지별 SEO · 동적 OG PNG | `src/app/opengraph-image.tsx`, `src/app/q/[slug]/opengraph-image.tsx`, `src/app/item/[slug]/opengraph-image.tsx`, `src/app/sitemap.ts` | `/`, `/q/[slug]`(7개), `/item/[slug]`(21개) 각각 고유 `title`·`description`·`canonical`·한글 PNG |
| 주간 자동 갱신 · 키 비노출 | `scripts/fetch-genrank.mjs`, `.github/workflows/weekly-refresh.yml`, `scripts/test.mjs` | `npm test` (API 키 무노출 및 데이터 정합성 자동 검증) |

## 모바일 · 반응형 배치 점검
- **레이아웃:** 단일 집중 컬럼 `max-w-[580px]`, 상단 밀리미터 눈금자 바, `Pretendard Variable` 웹폰트, `tabular-nums` 숫자 정렬
- **폭별 실측 기준:** `360px` / `390px` / `768px` / `1280px` 모든 폭에서 가로 넘침 `0px`, 본문 `12~15px`, 모든 주요 버튼·탭 터치 영역 `min-h-[40px~54px]`

## 사용한 GenRank.com API v2 경로
모든 호출은 주간 수집 스크립트(`scripts/fetch-genrank.mjs`)와 GitHub Actions에서만 수행하며, 브라우저는 저장된 정적 스냅샷(`data/genrank.json`)을 읽습니다. API 키는 환경변수(`GENRANK_API_KEY`)로만 읽으며 저장소·브라우저 코드에 포함되지 않습니다.

- `GET /api/v2/runs?language=ko&scope=national&weeks=12` — 완료된 측정 주 확인 및 주간 갱신 여부 판별
- `GET /api/v2/questions/{slug}/results?language=ko&week={YYYY-MM-DD}` — 아래 7개 질문 수집 (397편)
  - `office-desk-best-general-3` (책상 넓게 쓰는 모니터암 추천해 줘)
  - `office-desk-best-general-2` (공부할 때 쓰기 좋은 독서대 추천해 줘)
  - `desk-accessories-offer-value-money-ko` (가성비 좋은 데스크 정리용품은?)
  - `electronics-tvs-best-general-3` (가성비 좋은 사무용 모니터 추천해 줘)
  - `electronics-tvs-best-general` (디자인 작업용 모니터 추천해 줘)
  - `home-furniture-best-office-chair` (허리에 좋은 사무용 의자 추천해 줘)
  - `electronics-computers-best-general` (대학생 노트북 추천해 줘)

## 실행 방법
저장된 `data/genrank.json` 스냅샷이 포함되어 있어 **API 키 없이도 바로 실행**할 수 있습니다.

```bash
npm install
npm test
npm run build
npm run start
```

새 측정 주(매주 일요일) 데이터로 갱신할 때:
```bash
GENRANK_API_KEY=grk_your_key npm run refresh
```

## 출처 및 참고 자료
- **AI 추천 지수 데이터:** [GenRank.com](https://www.genrank.com/ko-kr) API v2
- **경추 하중 공식:** Kenneth K. Hansraj (2014), *Assessment of stresses in the cervical spine caused by posture and position of the head*, Surgical Technology International 25:277–279
- **글꼴:** Pretendard Variable (SIL OFL 1.1), IBM Plex Sans KR Bold (SIL OFL 1.1)
- **제품 제원:** 각 제조사 공개 제원표 기준
