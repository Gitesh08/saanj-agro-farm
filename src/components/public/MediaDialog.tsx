"use client";

import { useLayoutEffect, useRef } from "react";

interface MediaDialogProps {
  /** Read out by screen readers when the pop-up opens. */
  label: string;
  onClose: () => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Full-screen pop-up for photos and reels. The browser's own <dialog> moves focus in,
 * keeps it there, hides the page behind from screen readers and hands focus back on close.
 */
export default function MediaDialog({ label, onClose, className = "", children }: MediaDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // Layout effect: close() has to run while the element is still on the page to return focus.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`on-dark fixed inset-0 m-0 w-full h-full max-w-none max-h-none border-0 backdrop-blur-sm flex items-center justify-center ${className}`}
    >
      {children}
    </dialog>
  );
}
