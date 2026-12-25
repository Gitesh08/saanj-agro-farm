import type { CSSProperties } from "react";

interface IconProps {
  /** Material Symbols name, e.g. "arrow_forward". */
  name: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * The icon font draws icons from words ("arrow_forward"), which screen readers would read out.
 * So every icon is hidden from them: the button or link around it must carry its own text.
 */
export default function Icon({ name, className = "", style }: IconProps) {
  return (
    <span aria-hidden="true" style={style} className={`material-symbols-outlined ${className}`}>
      {name}
    </span>
  );
}
