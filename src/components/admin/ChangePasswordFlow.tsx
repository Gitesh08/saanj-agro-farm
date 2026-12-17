"use client";

import { useEffect, useRef, useState } from "react";
import { setAdminPassword } from "@/lib/adminAuth";

// UI-only flow: captcha and OTP are simulated on the client.
// TODO: swap makeCaptcha / handleSendOtp / handleVerifyOtp for real captcha + OTP APIs.

interface ChangePasswordFlowProps {
  email: string;
  onCancel: () => void;
  onDone: (message: string) => void;
}

type Step = "captcha" | "otp" | "password";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;
const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const inputClass =
  "w-full px-3.5 py-2.5 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/25 text-[14px] text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta";
const labelClass =
  "block font-mono-label text-[11px] uppercase tracking-[0.08em] text-earthy-teak mb-1";
const primaryBtn =
  "flex-1 py-2.5 rounded-lg bg-sunset-terracotta text-white hover:bg-primary text-[12px] font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed";
const secondaryBtn =
  "flex-1 py-2.5 rounded-lg border border-earthy-teak/25 text-[12px] font-semibold text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer";

interface Captcha {
  text: string;
  tilts: number[];
  lines: { x1: number; y1: number; x2: number; y2: number }[];
}

function makeCaptcha(): Captcha {
  const text = Array.from(
    { length: 5 },
    () => CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)]
  ).join("");
  return {
    text,
    tilts: text.split("").map(() => Math.round(Math.random() * 36 - 18)),
    lines: Array.from({ length: 4 }, () => ({
      x1: Math.random() * 140,
      y1: Math.random() * 44,
      x2: Math.random() * 140,
      y2: Math.random() * 44,
    })),
  };
}

const STEPS: { key: Step; label: string }[] = [
  { key: "captcha", label: "Verify" },
  { key: "otp", label: "OTP" },
  { key: "password", label: "New Password" },
];

export default function ChangePasswordFlow({ email, onCancel, onDone }: ChangePasswordFlowProps) {
  const [step, setStep] = useState<Step>("captcha");
  const [captcha, setCaptcha] = useState<Captcha>(makeCaptcha);
  const [captchaInput, setCaptchaInput] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [resendIn, setResendIn] = useState(0);
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const refreshCaptcha = () => {
    setCaptcha(makeCaptcha());
    setCaptchaInput("");
  };

  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (captchaInput.trim().toUpperCase() !== captcha.text) {
      setError("Captcha does not match. Try again.");
      refreshCaptcha();
      return;
    }
    setSending(true);
    setTimeout(() => {
      setSending(false);
      setOtp(Array(OTP_LENGTH).fill(""));
      setResendIn(RESEND_SECONDS);
      setStep("otp");
      setTimeout(() => otpRefs.current[0]?.focus(), 0);
    }, 700);
  };

  const handleResend = () => {
    setOtp(Array(OTP_LENGTH).fill(""));
    setResendIn(RESEND_SECONDS);
    setError("");
    otpRefs.current[0]?.focus();
  };

  const setOtpDigit = (index: number, value: string) => {
    const digits = value.replace(/\D/g, "");
    setError("");
    if (digits.length > 1) {
      // Pasted or autofilled code
      const filled = [...otp];
      digits.slice(0, OTP_LENGTH - index).split("").forEach((d, i) => (filled[index + i] = d));
      setOtp(filled);
      otpRefs.current[Math.min(index + digits.length, OTP_LENGTH - 1)]?.focus();
      return;
    }
    const filled = [...otp];
    filled[index] = digits;
    setOtp(filled);
    if (digits && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleOtpKey = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === "ArrowLeft" && index > 0) otpRefs.current[index - 1]?.focus();
    if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) otpRefs.current[index + 1]?.focus();
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.join("").length !== OTP_LENGTH) return setError("Enter the full 6-digit code.");
    setError("");
    setStep("password");
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (next.length < 6) return setError("New password must be at least 6 characters.");
    if (next !== confirm) return setError("New passwords do not match.");
    setAdminPassword(next);
    onDone("Password updated. Use it the next time you sign in.");
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="mt-4 pt-4 border-t border-earthy-teak/15">
      {/* Step indicator */}
      <ol className="flex items-center gap-2 mb-4">
        {STEPS.map((s, i) => (
          <li key={s.key} className="flex items-center gap-2 flex-1 min-w-0">
            <span
              className={`inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-semibold shrink-0 ${
                i < stepIndex
                  ? "bg-paddy-olive text-white"
                  : i === stepIndex
                  ? "bg-sunset-terracotta text-white"
                  : "bg-earthy-teak/15 text-earthy-teak"
              }`}
            >
              {i < stepIndex ? (
                <span className="material-symbols-outlined text-[13px] leading-none">check</span>
              ) : (
                i + 1
              )}
            </span>
            <span
              className={`font-mono-label text-[10px] uppercase tracking-[0.06em] truncate ${
                i === stepIndex ? "text-roasted-tamarind font-semibold" : "text-earthy-teak"
              }`}
            >
              {s.label}
            </span>
          </li>
        ))}
      </ol>

      {step === "captcha" && (
        <form onSubmit={handleSendOtp} className="space-y-3">
          <p className="text-[13px] text-earthy-teak">
            We&apos;ll send a 6-digit code to <strong className="text-roasted-tamarind">{email}</strong>.
            First, confirm you&apos;re not a bot.
          </p>
          <div>
            <span className={labelClass}>Captcha</span>
            <div className="flex items-center gap-2">
              <div
                aria-label="Captcha image"
                className="relative h-11 w-[140px] rounded-lg bg-sandstone-courtyard border border-earthy-teak/25 overflow-hidden select-none shrink-0"
              >
                <svg className="absolute inset-0" width="140" height="44" aria-hidden="true">
                  {captcha.lines.map((l, i) => (
                    <line key={i} {...l} stroke="currentColor" strokeWidth="1" className="text-earthy-teak/40" />
                  ))}
                </svg>
                <div className="relative h-full flex items-center justify-center gap-1.5 font-mono-label text-[20px] font-semibold text-roasted-tamarind">
                  {captcha.text.split("").map((ch, i) => (
                    <span key={i} style={{ transform: `rotate(${captcha.tilts[i]}deg)` }} className="inline-block">
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={refreshCaptcha}
                title="New captcha"
                aria-label="Get a new captcha"
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-earthy-teak/25 text-earthy-teak hover:text-roasted-tamarind hover:bg-sandstone-courtyard cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[19px] leading-none">refresh</span>
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="settings-captcha" className={labelClass}>Type the characters above</label>
            <input
              id="settings-captcha"
              required
              autoComplete="off"
              value={captchaInput}
              onChange={(e) => {
                setCaptchaInput(e.target.value);
                setError("");
              }}
              className={`${inputClass} font-mono-label uppercase tracking-[0.2em]`}
              maxLength={5}
            />
          </div>

          {error && <p className="text-[13px] text-error font-medium">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onCancel} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={sending} className={primaryBtn}>
              {sending ? "Sending..." : "Send OTP"}
            </button>
          </div>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} className="space-y-3">
          <p className="text-[13px] text-earthy-teak">
            Enter the 6-digit code sent to <strong className="text-roasted-tamarind">{email}</strong>.
          </p>
          <div className="flex justify-between gap-1.5 sm:gap-2">
            {otp.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  otpRefs.current[i] = el;
                }}
                value={d}
                onChange={(e) => setOtpDigit(i, e.target.value)}
                onKeyDown={(e) => handleOtpKey(i, e)}
                onFocus={(e) => e.target.select()}
                inputMode="numeric"
                autoComplete={i === 0 ? "one-time-code" : "off"}
                aria-label={`Digit ${i + 1}`}
                className="w-full min-w-0 h-12 rounded-lg bg-warm-khadi-ivory border border-earthy-teak/25 text-center font-mono-label text-[20px] font-semibold text-roasted-tamarind focus:outline-none focus:border-sunset-terracotta"
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-mono-label text-[10px] uppercase text-paddy-olive font-semibold">
              Demo · any 6 digits work
            </span>
            {resendIn > 0 ? (
              <span className="text-earthy-teak">Resend in 0:{String(resendIn).padStart(2, "0")}</span>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="font-semibold text-sunset-terracotta hover:text-primary cursor-pointer"
              >
                Resend OTP
              </button>
            )}
          </div>

          {error && <p className="text-[13px] text-error font-medium">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setError("");
                refreshCaptcha();
                setStep("captcha");
              }}
              className={secondaryBtn}
            >
              Back
            </button>
            <button type="submit" className={primaryBtn}>
              Verify OTP
            </button>
          </div>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handleSavePassword} className="space-y-3">
          <div>
            <label htmlFor="settings-new" className={labelClass}>New Password</label>
            <input
              id="settings-new"
              type="password"
              required
              autoFocus
              autoComplete="new-password"
              value={next}
              onChange={(e) => {
                setNext(e.target.value);
                setError("");
              }}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="settings-confirm" className={labelClass}>Confirm New Password</label>
            <input
              id="settings-confirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setError("");
              }}
              className={inputClass}
            />
          </div>

          {error && <p className="text-[13px] text-error font-medium">{error}</p>}

          <div className="flex gap-2 pt-1">
            <button type="button" onClick={onCancel} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn}>
              Update Password
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
