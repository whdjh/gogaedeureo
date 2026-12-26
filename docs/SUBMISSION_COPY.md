# GenRank.com 개발 트랙 재제출용 (폼 순서 그대로 복붙)

## 1. 작품 이름
```text
고개 들어
```

## 2. GitHub 커밋 주소
*(git push 후 최신 커밋 주소 복사)*

## 3. 배포 주소
```text
https://gogaedeureo-pi.vercel.app
```

## 4. 설명 (2,000자 이내 검증 완료)
```text
AI가 권한 모니터암·받침대·독서대·의자, 지금 내 목 각도와 책상 높이로 다시 고릅니다.

누가 언제: 목이 뻐근해 AI에게 모니터암·독서대를 추천받고 결제하기 직전, 내 책상 앞에서 엽니다.

찾은 것 (2026.10.25~12.20, 최근 9주 · 397편)
GenRank.com API v2로 모니터암·독서대·받침대(데스크 정리)·모니터 2종·의자·노트북 7개 질문의 실제 AI 답변 397편을 집계했습니다.
- AI 1위끼리 같이 사면 호환 불가: AI가 권한 사무용 모니터 1위(한성 32인치·6.8kg)를 가성비 모니터암 상위권(NB F80·최대 30인치)에 걸면 지원 크기 초과·처짐 위험
- 모니터암(66편)·노트북(66편)·작업용 모니터(66편) 답 198편 중 책상 높이 언급: 0편 / 198편
- 노트북 추천 답 66편 중 눈높이·거북목 언급: 0편 / 66편
- 전체 397편 기준: 책상·좌판 높이 13편(3.3%), 내하중·처짐 23편(5.8%), 눈높이 58편(14.7%)
첫 화면과 /q/[slug]에서 질문별 집계·AI 원문 발췌·GenRank 질문 원문 링크·측정 주를 바로 확인할 수 있습니다.

첫 화면에서 바로 쓰는 흐름 (로그인 없음)
1. 책상 세팅(#step-setup): 모니터/노트북, 화면 인치(10~49인치), 책상 높이(65~82cm)를 맞추면 표준 상단 높이와 무게가 자동 계산됩니다.
2. 목 각도 측정(#step-angle): 브라우저 URL 주소창이 눈높이에 오는 0° 기준을 안내하고, 전면 카메라(MediaPipe FaceLandmarker Yaw 보정 Pitch)로 고개 각도와 Hansraj(2014) 경추 하중(0°=4.5kg~60°=27.2kg)을 기기 안에서만 계산합니다(영상 전송 없음, 슬라이더 즉시 대체).
3. API 기반 맞춤 추천(#step-recommend): data/genrank.json의 실제 GenRank topEntities와 AI 원문 인용구를 모니터암·받침대·독서대·의자 4개 탭에서 지원 인치·내하중 75% 여유율·보증 연 비용으로 재정렬합니다. 제품 클릭 시 단면도 SVG가 관절 암·받침대·독서대로 바뀌며 개선 각도를 보여 줍니다(의자는 화면 높이를 바꾸지 않음을 명시).
4. 다음 행동과 재방문: 첫 화면 상단과 각 카드에서 [네이버 쇼핑 ↗] 바로 구매 이동, 검색어 복사, 결과 텍스트 복사, 1080×1080 PNG 카드 저장, [내 책상 저장] 전/후 비교, [일요일 재측정 알림](.ics).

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
