export default function LoadingPage() {
  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28] px-4 py-12">
      <div
        role="status"
        aria-live="polite"
        className="max-w-[580px] mx-auto rounded-3xl bg-white p-6 shadow-[0_1px_3px_rgba(25,31,40,0.05)] space-y-3"
      >
        <div className="text-xs font-bold text-[#03a66d]">고개 들어</div>
        <p className="text-sm font-semibold text-[#191f28]">
          GenRank.com 측정 자료와 목 각도 검산 화면을 불러오는 중입니다…
        </p>
        <p className="text-xs text-[#8b95a1]">
          연결이 3초 이상 느리면 저장된 최근 측정 주 스냅샷으로 먼저 열립니다.
        </p>
      </div>
    </div>
  );
}
