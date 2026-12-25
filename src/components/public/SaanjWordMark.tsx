interface SaanjWordMarkProps {
  className?: string;
}

export default function SaanjWordMark({
  className = "w-20 h-10 bg-roasted-tamarind",
}: SaanjWordMarkProps) {
  return (
    <span
      role="img"
      aria-label="सांज (Saanj)"
      className={`wordmark inline-block shrink-0 ${className}`}
      style={{
        WebkitMaskImage: "url('/saanj-word.png')",
        maskImage: "url('/saanj-word.png')",
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
}
