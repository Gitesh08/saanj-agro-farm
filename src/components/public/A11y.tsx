/** First stop on every public page: jumps past the header. Needs id="main" on the page's <main>. */
export function SkipLink() {
  return (
    <a href="#main" className="skip-link">
      Skip to main content
    </a>
  );
}

/** Tells screen reader users that a link leaves this tab. */
export function NewTab() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

/** Hidden text that is read out whenever it changes. */
export function Announce({ children }: { children: React.ReactNode }) {
  return (
    <p className="sr-only" aria-live="polite" aria-atomic="true">
      {children}
    </p>
  );
}
