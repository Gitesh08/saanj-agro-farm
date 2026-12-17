"use client";

export function AdminAuthSplash({
  checkFailed,
  onRetry,
}: {
  checkFailed: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="min-h-[100dvh] bg-warm-khadi-ivory font-admin text-roasted-tamarind flex flex-col items-center justify-center p-6 text-center">
      <div className="w-full max-w-xs bg-white/90 border border-earthy-teak/15 rounded-2xl p-6 shadow-xs flex flex-col items-center gap-4">
        <img
          src="/saanj-agro-tourism-logo.webp"
          alt="Saanj Agro Tourism Resort"
          width={512}
          height={512}
          className="w-14 h-14 object-contain shrink-0"
        />

        {checkFailed ? (
          <>
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-roasted-tamarind">
                Connection issue
              </p>
              <p className="text-[12.5px] text-earthy-teak leading-relaxed">
                Couldn&apos;t verify your session with the server. Check your internet connection.
              </p>
            </div>
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center justify-center gap-1.5 w-full h-10 px-4 rounded-xl bg-sunset-terracotta text-white text-[13px] font-semibold hover:bg-primary transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[17px] leading-none">
                refresh
              </span>
              <span>Try again</span>
            </button>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <p className="text-[14px] font-semibold text-roasted-tamarind">
                Opening Saanj Host Desk
              </p>
              <p className="text-[12px] text-earthy-teak">
                Verifying your owner session…
              </p>
            </div>
            <div className="w-full h-1.5 rounded-full bg-sandstone-courtyard overflow-hidden">
              <div className="h-full w-1/2 rounded-full bg-sunset-terracotta animate-pulse" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export function AdminContentSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading latest bookings and room availability"
      className="space-y-5"
    >
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-earthy-teak/15 text-[12px] text-earthy-teak shadow-2xs">
        <span className="material-symbols-outlined text-[15px] text-sunset-terracotta animate-spin leading-none">
          progress_activity
        </span>
        <span>Syncing latest bookings &amp; tariffs…</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-20 rounded-xl bg-white/85 border border-earthy-teak/12 p-4 space-y-2.5 animate-pulse"
          >
            <div className="h-2.5 w-24 rounded bg-sandstone-courtyard" />
            <div className="h-5 w-16 rounded bg-sandstone-courtyard/80" />
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-18 rounded-xl bg-white/85 border border-earthy-teak/12 p-4 flex items-center justify-between gap-4 animate-pulse"
          >
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-44 max-w-[60%] rounded bg-sandstone-courtyard" />
              <div className="h-2.5 w-28 rounded bg-sandstone-courtyard/70" />
            </div>
            <div className="h-6 w-20 rounded-full bg-sandstone-courtyard/80 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}
