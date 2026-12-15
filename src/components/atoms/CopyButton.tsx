import type { MouseEvent } from "react";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { useExperienceControls } from "../../context/ExperienceContext";
import { playClickChime, playHoverTick } from "../../utils/sound";

interface CopyButtonProps {
  text: string;
  idleLabel?: string;
  copiedLabel?: string;
  ariaLabel?: string;
  cursorLabel?: string;
  stopPropagation?: boolean;
  className?: string;
  onCopied?: () => void;
}

export const CopyButton = ({
  text,
  idleLabel,
  copiedLabel,
  ariaLabel = "Copy to clipboard",
  cursorLabel = "Copy",
  stopPropagation = false,
  className = "",
  onCopied,
}: CopyButtonProps) => {
  const { classicView, prefersReducedMotion } = useExperienceControls();
  const disableMotion = classicView || prefersReducedMotion;
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setCopied(false);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, [text]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopy = (e: MouseEvent<HTMLButtonElement>) => {
    if (stopPropagation) {
      e.preventDefault();
      e.stopPropagation();
    }
    navigator.clipboard?.writeText(text).catch(() => {});
    playClickChime();
    onCopied?.();
    setCopied(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setCopied(false);
      timerRef.current = null;
    }, 1800);
  };

  const label = copied ? copiedLabel : idleLabel;

  return (
    <button
      type="button"
      data-cursor-label={cursorLabel}
      aria-label={copied ? copiedLabel || "Copied" : ariaLabel}
      onMouseEnter={() => playHoverTick()}
      onClick={handleCopy}
      className={`cursor-target inline-flex items-center justify-center gap-1.5 rounded-xl border font-mono text-xs font-semibold transition-colors duration-200 ${
        copied
          ? "border-[#00CEA8]/60 bg-[#00CEA8]/15 text-[#00CEA8]"
          : "border-[#E8B86D]/25 bg-[#1A1816] text-[#E8B86D] hover:border-[#FF7A1A] hover:text-[#F5F0E6]"
      } ${className}`}
    >
      <span className="relative flex h-3.5 w-3.5 shrink-0 items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {copied ? (
            <motion.svg
              key="check"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={disableMotion ? false : { opacity: 0, scale: 0.65 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={disableMotion ? undefined : { opacity: 0, scale: 0.65 }}
              transition={{ duration: disableMotion ? 0 : 0.15 }}
              className="h-3.5 w-3.5 text-[#00CEA8]"
              aria-hidden="true"
            >
              <path d="M3.5 8.5L6.5 11.5L12.5 4.5" />
            </motion.svg>
          ) : (
            <motion.svg
              key="copy"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={disableMotion ? false : { opacity: 0, scale: 0.65 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={disableMotion ? undefined : { opacity: 0, scale: 0.65 }}
              transition={{ duration: disableMotion ? 0 : 0.15 }}
              className="h-3.5 w-3.5"
              aria-hidden="true"
            >
              <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.5" />
              <path d="M10.5 5.5V4A1.5 1.5 0 0 0 9 2.5H4A1.5 1.5 0 0 0 2.5 4v5.5A1.5 1.5 0 0 0 4 11h1.5" />
            </motion.svg>
          )}
        </AnimatePresence>
      </span>
      {(idleLabel || copiedLabel) && (
        <span className="inline-grid items-center whitespace-nowrap">
          <span className="col-start-1 row-start-1">{label}</span>
          {idleLabel && (
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">
              {idleLabel}
            </span>
          )}
          {copiedLabel && (
            <span className="invisible col-start-1 row-start-1" aria-hidden="true">
              {copiedLabel}
            </span>
          )}
        </span>
      )}
    </button>
  );
};
