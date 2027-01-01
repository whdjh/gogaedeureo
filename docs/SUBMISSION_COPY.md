# GenRank.com 개발 트랙 재제출용 (폼 순서 그대로 복붙)

## 1. 작품 이름
```text
고개 들어
```

## 2. GitHub 커밋 주소
```text
https://github.com/whdjh/gogaedeureo/commit/2f0ab339142c0744cf5345dc1611253e69b44fe0
```

## 3. 배포 주소
```text
https://gogaedeureo-pi.vercel.app
```

## 4. 설명 (1,689자 / 2,000자 이내 검증 완료)
```text
고개 30도면 목에 2L 생수 9병 — 첫 화면에서 머리를 끌어 생수병 무게를 체감하고, 내 목 각도와 책상 높이로 AI 추천 모니터암·받침대·독서대를 다시 고릅니다.

누가 언제: 목이 뻐근해 AI에게 모니터암·독서대를 추천받고 결제하기 직전, 내 책상 앞에서 엽니다.

이 서비스만의 발견 (2026.11.08~12.27, 최근 9주 · 370편)
GenRank.com API v2로 모니터암·독서대·받침대·모니터 2종·의자·노트북 7개 질문의 AI 답변 370편과 제조사 제원표를 교차 검산했습니다.
- AI 추천 모니터 × 모니터암 20조합 중 6개(30%) 장착 불가·처짐 위험: Apple Studio Display는 VESA 장착 불가, 사무용 1위(한성 32인치·6.8kg) × 인기 2위(NB F80·최대 30인치)는 크기 초과·처짐 위험
- 전체 370편 중 책상·좌판 높이 언급 15편(4.1%), 내하중·처짐 21편(5.7%), 눈높이 57편(15.4%)
모든 수치와 제품·질문에 해당 GenRank.com 브랜드(/e/)·질문(/q/)·카테고리(/c/) 직통 링크와 측정 주를 연결했습니다.

설명 없이 첫 화면에서 1초 만에 바로 쓰기 (로그인 없음 · 반응형)
1. 반응형 2컬럼/모바일: 데스크톱(1280px)은 좌측 고정 2L 생수병 캔버스 + 우측 처방전 2컬럼, 모바일(390px)은 단일 뷰 + 하단 플로팅 구매 바(360·390·768·1280px 가로 넘침 0px, README 실측 스크린샷 첨부).
2. 생수병 물리 캔버스 & 카메라 측정: 머리를 끌어 꺾거나 전면 카메라(얼굴 가림 ON, MediaPipe FaceLandmarker, 브라우저 내 처리)를 켜면 Hansraj(2014) 경추 하중만큼 2L 생수병(2~14병)이 쌓입니다.
3. 생수병 덜어내는 처방전: data/genrank.json의 실제 topEntities·AI 인용구로 모니터암·받침대·독서대·의자 1순위 처방과 대안을 제시합니다. 처방을 누르면 캔버스에서 생수병이 덜어집니다(의자는 화면 높이 +0cm 명시).
4. 다음 행동과 재방문: [네이버 쇼핑 ↗], 검색어 복사, 진단 카드 PNG, 누적 각도 기록장(스파크라인), 일요일 알림(.ics).

쓴 GenRank.com API v2 경로 (scripts/fetch-genrank.mjs)
- GET /api/v2/runs?language=ko&scope=national&weeks=12
- GET /api/v2/questions/{slug}/results?language=ko&week={YYYY-MM-DD} (7개 질문 370편)
data/genrank.json에 저장하고 GitHub Actions로 매주 갱신합니다. API 키는 환경변수(GENRANK_API_KEY)로만 읽습니다.

SEO·오류 안내·실행
- 36개 정적/SSR 경로(/, /q/[slug] 7개, /item/[slug] 21개)별 title·description·canonical·한글 og:image
- 오류·빈결과·느린응답: [최신 주 확인], [필터 초기화], /?demo=nocam|denied|slow|api|empty
- 실행: npm install && npm test && npm run build && npm run start (키 없이 실행, 갱신은 GENRANK_API_KEY=... npm run refresh)

출처: GenRank.com
```
