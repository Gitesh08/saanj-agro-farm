import Link from "next/link";

/** The ivory card used by the sign-in and setup screens. */
export default function AuthCard({
  title,
  intro,
  children,
  wide = false,
}: {
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-[100dvh] bg-warm-khadi-ivory flex flex-col items-center justify-center px-3 py-6 min-[360px]:px-4 min-[360px]:py-8 sm:p-6 font-admin text-roasted-tamarind">
      <div
        className={`w-full min-w-0 ${wide ? "max-w-lg" : "max-w-md"} bg-sandstone-courtyard/90 border border-earthy-teak/20 rounded-xl px-4 py-6 min-[360px]:px-5 sm:p-8 shadow-sm`}
      >
        <div className="border-b border-earthy-teak/15 pb-5 mb-6">
          <p className="font-mono-label text-[11px] uppercase tracking-[0.12em] text-sunset-terracotta mb-1">
            Saanj Agro Tourism Resort
          </p>
          <h1 className="font-editorial text-[30px] sm:text-[34px] text-roasted-tamarind leading-tight font-normal">
            {title}
          </h1>
          {intro && <p className="text-[14px] text-earthy-teak mt-1.5">{intro}</p>}
        </div>
        {children}
      </div>
      <Link href="/" className="mt-6 text-[13px] text-earthy-teak hover:text-roasted-tamarind">
        ← Back to the resort website
      </Link>
    </div>
  );
}

export const inputClass =
  "w-full px-3.5 py-3 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/25 text-[15px] text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta";

export const labelClass =
  "block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1";

export const primaryButton =
  "w-full flex items-center justify-center gap-2 py-3.5 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-roasted-tamarind transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";

export const secondaryButton =
  "w-full flex items-center justify-center gap-2 py-3 rounded-lg border border-earthy-teak/25 text-[13px] font-medium text-roasted-tamarind hover:bg-warm-khadi-ivory transition-colors cursor-pointer disabled:opacity-60";
