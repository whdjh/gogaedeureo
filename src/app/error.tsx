"use client";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  return (
    <div className="min-h-screen bg-[#f4f5f7] text-[#191f28] flex items-center justify-center px-4">
      <div
        role="alert"
        className="w-full max-w-[460px] rounded-3xl bg-white p-6 shadow-[0_1px_3px_rgba(25,31,40,0.06)] space-y-4"
      >
        <div className="text-xs font-bold text-[#f04452]">화면 불러오기 오류</div>
        <h1 className="text-lg font-extrabold tracking-tight">
          측정 자료를 불러오는 중 일시적인 오류가 발생했습니다.
        </h1>
        <p className="text-xs text-[#4e5968] leading-relaxed">
          네트워크 상태가 불안정하거나 저장된 GenRank.com 스냅샷을 읽지 못했습니다. 아래 버튼을 눌러 다시 불러와 주세요.
        </p>
        {error?.message && (
          <p className="rounded-xl bg-[#f8f9fb] px-3 py-2 text-[11px] text-[#8b95a1] break-all">
            사유: {error.message}
          </p>
        )}
        <button
          type="button"
          onClick={() => reset()}
          className="w-full min-h-[48px] rounded-2xl bg-[#191f28] text-white text-sm font-bold hover:bg-[#333d4b] cursor-pointer"
        >
          다시 불러오기
        </button>
      </div>
    </div>
  );
}
