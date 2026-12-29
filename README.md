# 고개 들어

> AI가 권한 모니터암·받침대·독서대·의자, 지금 내 목 각도와 책상 높이로 다시 고릅니다.

- **배포 주소:** https://gogaedeureo-pi.vercel.app
- **출처:** [GenRank.com](https://www.genrank.com/ko-kr) API v2 (`2026-11-08` ~ `2026-12-27`, 최근 9주)

## 누가 언제 쓰나요
목이 뻐근해서 AI에게 *"모니터암 추천해 줘"*, *"공부할 때 쓰는 독서대 추천해 줘"*라고 물어본 뒤 **결제하기 직전, 지금 내 책상 앞**에서 엽니다.

## GenRank.com 데이터에서 찾은 3가지 함정 (최근 9주, 370편 실측)
모니터암·독서대·데스크 정리(받침대)·사무용 모니터·작업용 모니터·사무용 의자·노트북 **7개 질문**의 실제 AI 답변 **370편**과 제조사 공개 제원을 교차 검산한 결과 (첫 화면 히어로 바로 아래에서 실제 AI 인용구·GenRank 원문 링크와 함께 확인 가능):
1. **교차 제원 함정 — AI 1~3위 모니터 × AI 1~4위 모니터암 20조합 중 6개(30%) 장착 불가·처짐 위험:** 작업용 상위(`Apple Studio Display`, 17회)는 기본 스탠드 일체형이라 VESA 모니터암 장착 자체가 불가하며, 사무용 1위(`한성 TFG32Q10P`, 16회·32인치·6.8kg)를 인기 2위 `NB F80`(25회·최대 30인치·9kg)에 걸면 크기 초과·내하중 76% 처짐 위험이 발생합니다.
2. **55배 가격의 역설 — 215만 원 의자 vs 3.9만 원 모니터암:** AI가 허리 의자 1위로 41회 권한 `허먼밀러 에어론`(215만 원)은 화면 높이를 0cm 올려 목 하중 개선이 `0kg`인 반면, `카멜마운트 CA1`(3.9만 원)은 30° 숙인 목을 5°로 펴 **2L 생수 7병(-13.6kg)**을 덜어냅니다.
3. **AI 카테고리별 망각률 대조 — 독서대 58% vs 대학생 노트북 0%:** 독서대 답변 60편 중 35편(58%)은 눈높이·거북목을 강조했지만, 정작 72cm 책상에서 목이 35~40°(생수 10병) 꺾이는 대학생 노트북 답변 62편 중 눈높이 언급은 `0편(0%)`, 모니터암 답변 62편 중 책상 높이 언급도 `0편(0%)`이었습니다.

## 핵심 기능 (설명 없이 첫 화면에서 1초 만에 바로 체험)
1. **2L 생수병 중력 물리 캔버스 (`NeckBottleCanvas.tsx`):** 첫 화면을 열자마자 긴 안내 없이 사람 머리를 손가락·마우스로 끌어 꺾거나 전면 카메라를 켜면, Hansraj(2014) 경추 하중(`0°=4.5kg`~`60°=27.2kg`)만큼 **2L 생수병(2~14병)이 실제 중력·바운스로 쿵쿵 떨어져 쌓입니다.** 아래에서 AI 추천 제품을 누르면 몇 병을 덜어내는지 즉시 표시됩니다.
2. **프라이버시 블러 전면 카메라 측정 (`CameraNeckMeter.tsx`):** 측정 안내는 `측정 팁`으로 접어 첫 화면 진입 장벽을 없앴고, 기본 `얼굴 가림 ON` 상태로 MediaPipe `FaceLandmarker`(Yaw 보정 Pitch)가 브라우저 안에서만 각도를 계산합니다(영상 서버 전송 없음, 슬라이더 즉시 대체).
3. **내 목 각도 기록장 & 모바일 플로팅 요약 바 (`DeskPostureApp.tsx`):** `data/genrank.json`의 실제 GenRank `topEntities`와 AI 원문 인용구를 `모니터암 · 받침대 · 독서대 · 의자` 4개 탭에서 지원 인치·내하중 75% 여유율·보증 연 비용으로 처방합니다. 기기 내 누적 목 각도 기록장(추이 스파크라인 + 주간 GenRank 갱신 알림 + 일요일 `.ics` 알림)과 모바일 스크롤 시 하단 플로팅 요약 바로 바로 구매(`네이버 쇼핑 ↗`)까지 이어집니다.

## 심사 항목별 코드 · 화면 근거
| 항목 | 구현 근거 (파일 · 함수) | 확인 방법 |
| :--- | :--- | :--- |
| GenRank API 데이터 기반 추천 | `src/lib/products.ts` (`getProductsWithGenRank`, `getZeroMentionHighlights`), `data/genrank.json` | 첫 화면 추천 카드별 AI 언급 수·원문 인용구·`GenRank 브랜드 ↗`·`질문 원문 ↗` |
| 카메라 목 각도 · 경추 하중 | `src/components/CameraNeckMeter.tsx`, `src/lib/ergonomics.ts` (`calcCervicalLoadKg`) | 첫 화면 `#step-angle`에서 카메라 측정 또는 슬라이더 조작 |
| 다음 행동 · 재방문 | `src/components/DeskPostureApp.tsx` (`네이버 쇼핑 ↗` 구매 링크, `copyToClipboard`, `downloadResultCardPng`, `handleSaveDesk`, `downloadWeeklyReminderIcs`) | 첫 화면 상단 1위 미리보기 및 제품 카드별 `네이버 쇼핑 ↗`·검색어 복사·PNG 저장·내 책상 저장·일요일 알림 |
| 오류 · 느린 응답 · 빈 결과 안내 | `src/app/api/genrank/route.ts`, `DeskPostureApp.tsx` (`checkLatestSnapshot` 실제 fetch 타임아웃/오류 재시도/빈 결과 필터 초기화), `src/app/error.tsx`, `src/app/loading.tsx`, `CameraNeckMeter.tsx` | `최신 주 확인` 버튼, 필터 빈 결과 `[필터 초기화]`, `/api/genrank?simulate=error\|empty\|slow`, `/?demo=nocam\|denied\|slow\|api\|empty` |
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
