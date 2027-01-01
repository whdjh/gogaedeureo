# 고개 들어

> 고개 30도면 목에 2L 생수 9병 — 내 목 각도와 책상 높이로 AI 추천 모니터암·받침대·독서대를 다시 고릅니다.

- **배포 주소:** https://gogaedeureo-pi.vercel.app
- **출처:** [GenRank.com 오피스 데스크](https://www.genrank.com/ko-kr/c/office-desk) API v2 (`2026-11-08` ~ `2026-12-27`, 최근 9주)

## 화면 미리보기 (데스크톱 1280px · 모바일 390px 실측)
`scripts/capture-screenshots.mjs`(Chrome CDP)로 `360px / 390px / 768px / 1280px` 전 폭 가로 넘침 `0px` 검증 완료.
- **데스크톱 (`lg:`, 1280px):** 좌측 고정(sticky) 2L 생수병 물리 캔버스 + 우측 실시간 처방전 2컬럼 배치
- **모바일 (`< lg`, 390px):** 단일 컴팩트 뷰 + 스크롤 시 하단 플로팅 요약·구매 바

| 데스크톱 (1280×900, 2컬럼) | 모바일 (390×844, 1컬럼) |
| :---: | :---: |
| ![데스크톱 1280px 화면](docs/desktop-1280.png) | ![모바일 390px 화면](docs/mobile-390.png) |

## 누가 언제 쓰나요
목이 뻐근해서 AI에게 *"모니터암 추천해 줘"*, *"공부할 때 쓰는 독서대 추천해 줘"*라고 물어본 뒤 **결제하기 직전, 지금 내 책상 앞**에서 엽니다. 긴 설명을 읽지 않고 첫 화면에서 바로 머리를 끌어 꺾거나(또는 전면 카메라 3초 측정) 옆 처방을 눌러 생수병이 몇 병 덜어지는지 확인합니다.

## 이 서비스만의 데이터 발견: AI 추천 모니터 × AI 추천 모니터암 20조합 중 6개(30%) 장착 불가·처짐 위험
[GenRank.com](https://www.genrank.com/ko-kr/q/office-desk-best-general-3) 상위 모니터 5종과 상위 모니터암 4종의 실제 AI 답변(최근 9주 370편)과 제조사 공개 VESA·크기·내하중 75% 여유율을 교차 검산한 결과입니다:
- **장착 자체 불가:** 작업용 상위 [`Apple Studio Display`](https://www.genrank.com/ko-kr/e/apple-studio-display)는 기본 스탠드 일체형이라 VESA 모니터암 4종 모두 장착 불가
- **크기 초과·처짐 위험:** 사무용 1위 [`한성 TFG32Q10P`](https://www.genrank.com/ko-kr/e/%ED%95%9C%EC%84%B1-tfg32q10p)(32인치·6.8kg)를 인기 2위 [`NB F80`](https://www.genrank.com/ko-kr/e/nb-f80)(최대 30인치·9kg)에 걸면 지원 크기 초과 및 내하중 76% 처짐 위험
- **책상 높이·눈높이 누락:** 모니터암·노트북·작업용 모니터 AI 답변에서 책상 높이·눈높이 수치를 안내하지 않아, 사용자가 선택한 인치·책상 높이에 맞춰 실시간 경고와 교차 매트릭스로 보완

## 핵심 기능
1. **2L 생수병 중력 물리 캔버스 (`src/components/NeckBottleCanvas.tsx`):** 첫 화면을 열자마자 Hansraj(2014) 경추 하중(`0°=4.5kg`~`60°=27.2kg`)만큼 2L 생수병(2~14병)이 쌓여 있으며, 머리를 드래그하거나 우측 처방을 누르면 생수병이 실시간으로 덜어집니다.
2. **프라이버시 블러 전면 카메라 측정 (`src/components/CameraNeckMeter.tsx`):** 기본 `얼굴 가림 ON` 상태로 MediaPipe `FaceLandmarker`(Yaw 보정 Pitch)가 브라우저 안에서만 목 각도를 계산합니다(영상 서버 전송 없음, 슬라이더 즉시 대체).
3. **생수병 덜어내는 처방전 & 내 목 각도 기록장 (`DeskPostureApp.tsx`, `PrescriptionCard.tsx`, `DeskSetupBar.tsx`, `PostureHistoryBar.tsx`):** `data/genrank.json`의 실제 GenRank `topEntities`·AI 원문 인용구·개별 브랜드/질문 링크를 바탕으로 최적 처방을 제시하고, 기기 내 누적 기록장(스파크라인)·진단 카드 PNG·매주 일요일 `.ics` 알림·네이버 쇼핑 바로가기로 이어집니다.

## 심사 항목별 코드 · 화면 근거
| 항목 | 구현 근거 (파일 · 함수) | 확인 방법 |
| :--- | :--- | :--- |
| GenRank API 데이터 기반 처방 | `src/lib/products.ts` (`getProductsWithGenRank`, `getCrossCompatibilityReport`), `data/genrank.json` | 첫 화면 처방 카드별 AI 언급 수·원문 인용구·개별 브랜드/질문 직통 링크 및 20조합 교차 매트릭스 |
| 카메라 목 각도 · 경추 하중 | `src/components/CameraNeckMeter.tsx`, `src/components/NeckBottleCanvas.tsx`, `src/lib/ergonomics.ts` | 첫 화면 좌측(모바일 상단) 캔버스 드래그, 카메라 측정 또는 슬라이더 조작 |
| 반응형 · 모바일 완성도 | `src/app/page.tsx`, `src/components/DeskPostureApp.tsx`, `scripts/capture-screenshots.mjs` | 데스크톱 2컬럼(`docs/desktop-1280.png`) · 모바일 1컬럼(`docs/mobile-390.png`), 전 폭 가로 넘침 `0px` |
| 오류 · 느린 응답 · 빈 결과 안내 | `src/app/api/genrank/route.ts`, `src/components/DeskPostureApp.tsx`, `src/app/error.tsx`, `src/app/loading.tsx` | `최신 주 확인`, 필터 빈 결과 `[필터 초기화]`, `/api/genrank?simulate=error\|empty\|slow`, `/?demo=nocam\|denied\|slow\|api\|empty` |
| 페이지별 SEO · 동적 OG PNG | `src/app/opengraph-image.tsx`, `src/app/q/[slug]/opengraph-image.tsx`, `src/app/item/[slug]/opengraph-image.tsx`, `src/app/sitemap.ts` | `/`, `/q/[slug]`(7개), `/item/[slug]`(21개) 각각 고유 `title`·`description`·`canonical`·한글 PNG |
| 주간 자동 갱신 · 키 비노출 | `scripts/fetch-genrank.mjs`, `.github/workflows/weekly-refresh.yml`, `scripts/test.mjs` | `npm test` (API 키 무노출 및 데이터 정합성 자동 검증) |

## 사용한 GenRank.com API v2 경로
모든 호출은 주간 수집 스크립트(`scripts/fetch-genrank.mjs`)와 GitHub Actions에서만 수행하며, 브라우저는 저장된 정적 스냅샷(`data/genrank.json`)을 읽습니다. API 키는 환경변수(`GENRANK_API_KEY`)로만 읽으며 저장소·브라우저 코드에 포함되지 않습니다.

- `GET /api/v2/runs?language=ko&scope=national&weeks=12` — 완료된 측정 주 확인 및 주간 갱신 여부 판별
- `GET /api/v2/questions/{slug}/results?language=ko&week={YYYY-MM-DD}` — 아래 7개 질문 수집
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
- **AI 추천 지수 데이터:** [GenRank.com](https://www.genrank.com/ko-kr/c/office-desk) API v2
- **경추 하중 공식:** Kenneth K. Hansraj (2014), *Assessment of stresses in the cervical spine caused by posture and position of the head*, Surgical Technology International 25:277–279
- **글꼴:** Pretendard Variable (SIL OFL 1.1), IBM Plex Sans KR Bold (SIL OFL 1.1)
- **제품 제원:** 각 제조사 공개 제원표 기준
