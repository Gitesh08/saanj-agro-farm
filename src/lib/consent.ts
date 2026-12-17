export type ConsentChoice = "accepted" | "essential";

export interface ConsentState {
  choice: ConsentChoice;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = "saanj_cookie_consent_v1";
export const OPEN_COOKIE_NOTICE_EVENT = "saanj:open-cookie-notice";
export const CONSENT_UPDATED_EVENT = "saanj:consent-updated";

export function readConsent(): ConsentState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentState>;
    if (parsed.choice === "accepted" || parsed.choice === "essential") {
      return {
        choice: parsed.choice,
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export function saveConsent(choice: ConsentChoice): ConsentState {
  const state: ConsentState = {
    choice,
    updatedAt: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage write errors
    }

    // Future-ready Google Analytics / Consent Mode v2 bridge
    const w = window as unknown as {
      gtag?: (...args: unknown[]) => void;
    };
    if (typeof w.gtag === "function") {
      w.gtag("consent", "update", {
        analytics_storage: choice === "accepted" ? "granted" : "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
    }

    window.dispatchEvent(
      new CustomEvent(CONSENT_UPDATED_EVENT, { detail: state })
    );
  }

  return state;
}

export function openCookiePreferences(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_NOTICE_EVENT));
  }
}
