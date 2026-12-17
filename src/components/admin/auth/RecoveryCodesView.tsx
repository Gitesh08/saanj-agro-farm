"use client";

import { useState } from "react";

/** Shows fresh recovery codes once, with copy and download, and asks the owner to confirm. */
export default function RecoveryCodesView({
  codes,
  onDone,
  doneLabel = "Continue",
}: {
  codes: string[];
  onDone: () => void;
  doneLabel?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const text = [
    "Saanj admin recovery codes",
    `Created ${new Date().toLocaleString()}`,
    "Each code works once, together with a code sent to your email.",
    "",
    ...codes,
  ].join("\n");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: download still works */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "saanj-admin-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <p className="text-[14px] text-roasted-tamarind">
        If you lose your phone or passkey, you can still get in with an email code plus one of these.
        Keep them somewhere safe, away from this device: a password manager or a printed sheet at home.
        You won&apos;t see them again.
      </p>
      <ul className="grid grid-cols-2 gap-2 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/15 p-3">
        {codes.map((c) => (
          <li key={c} className="font-mono-label text-[14px] sm:text-[15px] tracking-[0.08em] text-center py-1.5 select-all">
            {c}
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={copy}
          className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-earthy-teak/25 text-[13px] font-medium hover:bg-warm-khadi-ivory cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px] leading-none">{copied ? "check" : "content_copy"}</span>
          {copied ? "Copied" : "Copy all"}
        </button>
        <button
          type="button"
          onClick={download}
          className="flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-earthy-teak/25 text-[13px] font-medium hover:bg-warm-khadi-ivory cursor-pointer"
        >
          <span className="material-symbols-outlined text-[17px] leading-none">download</span>
          Download
        </button>
      </div>
      <label className="flex items-start gap-2.5 text-[14px] cursor-pointer">
        <input
          type="checkbox"
          checked={saved}
          onChange={(e) => setSaved(e.target.checked)}
          className="mt-0.5 h-4.5 w-4.5 accent-sunset-terracotta"
        />
        I&apos;ve saved these codes somewhere safe.
      </label>
      <button
        type="button"
        disabled={!saved}
        onClick={onDone}
        className="w-full py-3.5 rounded-lg bg-starlit-banyan-night text-warm-khadi-ivory text-[13px] font-semibold uppercase tracking-[0.06em] hover:bg-roasted-tamarind transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {doneLabel}
      </button>
    </div>
  );
}
