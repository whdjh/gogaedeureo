# 고개 들어

> AI가 권한 모니터암·독서대·모니터·의자, 지금 내 목 각도와 책상 높이로 다시 고릅니다.

## 누가 언제 쓰나요
목이 뻐근해서 AI에게 *"모니터암 추천해 줘"*, *"공부할 때 쓰는 독서대 추천해 줘"*, *"가성비 사무용 모니터 추천해 줘"*라고 물어보고 **결제하기 직전, 지금 내 책상 앞**에서 엽니다.

## GenRank.com 데이터에서 찾은 빈틈 (최근 9주, 2026.10.25~12.20)
모니터암·독서대·모니터 받침대(데스크 정리)·사무용 모니터·작업용 모니터·사무용 의자·노트북 **7개 질문**의 AI 답변 **397편**을 규칙으로 집계한 결과:
- **책상 높이·좌판 높이 언급:** `13편 / 397편` (3.3%)
- **내하중 여유율·처짐·장력 조절(오래 쓰기) 언급:** `23편 / 397편` (5.8%)
- **구체적인 각도(N도) 언급:** `45편 / 397편` (11.4%)
- **눈높이·거북목·목 건강 언급:** `58편 / 397편` (14.7%)

또한 가성비 사무용 모니터 상위 추천작(`LG전자 27MR400` 등)은 기본 스탠드 높이 조절이 불가능해 별도 모니터암 조합이 필수이며, 32인치 대형 모니터(약 7.2kg)는 일반 저가형 암(최대 9kg)에 장착 시 내하중 80%를 넘어 장기 처짐 위험이 큽니다.

## 핵심 기능 (3스텝 흐름)
1. **STEP 1 · 내 책상 세팅:** 모니터/노트북 전환, 화면 크기(인치 직접 입력·빠른 선택) 및 책상 높이(65~82cm)를 입력하면 표준 화면 상단 높이와 무게가 자동 계산됩니다.
2. **STEP 2 · 전면 카메라 목 각도 측정:** 브라우저 상단 URL 주소창 눈높이(0°) 기준 세팅 가이드와 실시간 수평 기준선을 보며 MediaPipe `FaceLandmarker`로 고개 숙임 각도(Yaw 보정 Pitch)와 Hansraj(2014) 경추 하중(`0°=4.5kg`, `15°=12.2kg`, `30°=18.1kg`, `45°=22.2kg`, `60°=27.2kg`)을 측정합니다. 카메라가 없거나 권한을 거부하면 슬라이더로 즉시 계산할 수 있습니다.
3. **STEP 3 · 내 책상 맞춤 추천 (모니터암 · 받침대 · 독서대 · 의자):** 현재 화면 상단 높이에서 목표 눈높이까지 필요한 상승(cm), 내하중 75% 여유율, 지원 인치 초과 여부, 보증 연 환산 비용을 반영해 정렬하며, 구매 검색어 복사·결과 카드 PNG 저장·내 책상 저장(`localStorage`)·일요일 재측정 캘린더(.ics) 알림으로 이어집니다.

## 사용한 GenRank.com API v2 경로
모든 호출은 빌드·갱신 스크립트(`scripts/fetch-genrank.mjs`)에서만 수행하며, 브라우저는 저장된 정적 스냅샷(`data/genrank.json`)을 읽습니다. API 키는 환경변수(`GENRANK_API_KEY`)로만 읽으며 저장소나 클라이언트 코드에 포함되지 않습니다.

- `GET /api/v2/runs?language=ko&scope=national&weeks=12` — 완료된 측정 주 확인 및 주간 갱신 여부 판별
- `GET /api/v2/questions/{slug}/results?language=ko&week={YYYY-MM-DD}` — 아래 7개 질문의 AI 답변 원문 및 추천 엔티티 수집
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

## 오류 · 예외 상태 확인 경로
- `/?demo=nocam` — 카메라 없는 기기 안내 + 슬라이더 대체
- `/?demo=denied` — 카메라 권한 거부 안내 + 슬라이더 대체
- `/?demo=slow` — 3초 이상 지연 시 저장 스냅샷 우선 표시 안내
- `/?demo=api` — API 일시 오류 시 저장 스냅샷 폴백 안내
- `/?demo=empty` — 조건에 맞는 제품이 없을 때 빈 결과 안내

## 개별 페이지 구조 (검색 노출 · OG 이미지)
- `/` — 내 목 각도 측정 · 책상 높이 검산 · 7개 질문 빈틈 집계
- `/q/[slug]` — 질문별 4주 집계, AI 모델별 원문 발췌, GenRank.com 원문 링크
- `/item/[slug]` — 제품별 제원, 화면 크기별 내하중 여유율 판정, GenRank.com 브랜드 페이지 링크
- 각 경로마다 고유 `<title>`, `meta description`, 동적 `opengraph-image`(1200×630)를 생성합니다.

## 출처 및 참고 자료
- **AI 추천 지수 데이터:** [GenRank.com](https://www.genrank.com/ko-kr) API v2
- **경추 하중 공식:** Kenneth K. Hansraj (2014), *Assessment of stresses in the cervical spine caused by posture and position of the head*, Surgical Technology International 25:277–279
- **OG 이미지 한글 글꼴:** IBM Plex Sans KR Bold (SIL Open Font License 1.1)
- **제품 제원:** 각 제조사 공개 제원표 기준 (높이 조절 범위, 지지 하중, 보증기간)
