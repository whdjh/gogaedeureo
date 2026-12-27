# GenRank.com 개발 트랙 재제출용 (폼 순서 그대로 복붙)

## 1. 작품 이름
```text
고개 들어
```

## 2. 배포 주소
```text
https://gogaedeureo-pi.vercel.app
```

## 3. 설명 (2,000자 이내 검증 완료)
```text
고개 30도면 목에 2L 생수 9병 — 첫 화면에서 바로 머리를 끌어 생수병 무게를 체감하고, 내 목 각도와 책상 높이로 AI 추천 모니터암·받침대·독서대를 다시 고릅니다.

누가 언제: 목이 뻐근해 AI에게 모니터암·독서대를 추천받고 결제하기 직전, 내 책상 앞에서 엽니다.

찾은 것 (2026.10.25~12.20, 최근 9주 · 397편)
GenRank.com API v2로 모니터암·독서대·받침대(데스크 정리)·모니터 2종·의자·노트북 7개 질문의 실제 AI 답변 397편을 집계했습니다.
- AI 1위끼리 같이 사면 호환 불가: AI가 권한 사무용 모니터 1위(한성 32인치·6.8kg)를 가성비 모니터암 상위권(NB F80·최대 30인치)에 걸면 지원 크기 초과·처짐 위험
- 모니터암(66편)·노트북(66편)·작업용 모니터(66편) 답 198편 중 책상 높이 언급: 0편 / 198편
- 노트북 추천 답 66편 중 눈높이·거북목 언급: 0편 / 66편
- 전체 397편 기준: 책상·좌판 높이 13편(3.3%), 내하중·처짐 23편(5.8%), 눈높이 58편(14.7%)
모든 숫자 데이터 자체에 해당 GenRank.com 질문·브랜드 원문 링크와 측정 주를 직접 연결했습니다.

설명 없이 첫 화면에서 1초 만에 바로 쓰기 (로그인 없음)
1. 2L 생수병 물리 캔버스: 첫 화면의 사람 머리를 직접 끌어 꺾거나 전면 카메라(기본 얼굴 가림 ON, MediaPipe FaceLandmarker Yaw 보정 Pitch, 브라우저 URL 주소창 0° 기준)를 켜면 Hansraj(2014) 경추 하중(0°=4.5kg~60°=27.2kg)만큼 2L 생수병(2~14병)이 중력·바운스로 떨어져 쌓입니다.
2. 바로 추천과 책상 변경: 현재 기준 추천 1위와 네이버 쇼핑 바로 보기가 첫 화면에 바로 뜨며, [내 책상 변경]에서 모니터/노트북·인치(10~49")·책상 높이(65~82cm)를 한 번에 조절합니다.
3. API 기반 맞춤 추천: data/genrank.json의 실제 GenRank topEntities와 AI 원문 인용구를 모니터암·받침대·독서대·의자 4개 탭에서 지원 인치·내하중 75% 여유율·보증 연 비용으로 정렬합니다. 제품 클릭 시 생수병 몇 병을 덜어내는지, 단면도 SVG(관절 암·받침대·독서대)가 즉시 바뀝니다(의자는 화면 높이를 바꾸지 않음을 명시).
4. 다음 행동과 재방문: [네이버 쇼핑 ↗] 바로 구매, 검색어 복사, 1080×1080 PNG 카드 저장, [내 책상 저장] 전/후 비교, [일요일 재측정 알림](.ics).

쓴 GenRank.com API v2 경로 (scripts/fetch-genrank.mjs)
- GET /api/v2/runs?language=ko&scope=national&weeks=12
- GET /api/v2/questions/{slug}/results?language=ko&week={YYYY-MM-DD} (7개 질문 397편)
응답은 data/genrank.json에 저장하고 GitHub Actions로 매주 갱신합니다. API 키는 환경변수(GENRANK_API_KEY)로만 읽습니다.

SEO·오류 안내·실행
- 35개 정적/SSR 경로(/, /q/[slug] 7개, /item/[slug] 21개)별 고유 title·description·canonical·한글 og:image
- 오류 확인(error.tsx, loading.tsx, page.tsx SSR): /?demo=nocam, denied, slow, api, empty
- 실행: npm install && npm test && npm run build && npm run start (키 없이 실행, 갱신은 GENRANK_API_KEY=... npm run refresh)

출처: GenRank.com
```
