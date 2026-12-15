import React, { useCallback, useEffect, useRef, useState } from "react";

import { useExperienceControls } from "../../context/ExperienceContext";

interface DecryptedTextProps {
  text: string;
  className?: string;
  trigger?: "view" | "hover" | "both";
  accentColor?: string;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/•_";
const DURATION_MS = 450;
const SCRAMBLE_TICK_MS = 38;
const DECODE_COOLDOWN_MS = 1500;

interface DisplayChar {
  char: string;
  accent: boolean;
}

const isFixedChar = (ch: string): boolean => ch === "\n" || /\s/.test(ch);

const splitDisplayLines = (chars: DisplayChar[]): DisplayChar[][] => {
  const lines: DisplayChar[][] = [];
  let current: DisplayChar[] = [];
  for (const item of chars) {
    if (item.char === "\n") {
      lines.push(current);
      current = [];
    } else {
      current.push(item);
    }
  }
  lines.push(current);
  return lines;
};

export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  className = "",
  trigger = "both",
  accentColor = "#FF7A1A",
}) => {
  const { prefersReducedMotion } = useExperienceControls();
  const containerRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number>(0);
  const hasViewedRef = useRef(false);
  const lastDecodeStartRef = useRef<number>(0);
  const [displayChars, setDisplayChars] = useState<DisplayChar[] | null>(null);

  const hasExplicitLines = text.includes("\n");
  const outerClassName = className ? `font-mono ${className}` : "font-mono";

  const cancelAnimation = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const startDecode = useCallback(() => {
    if (prefersReducedMotion || typeof window === "undefined") {
      setDisplayChars(null);
      return;
    }

    const nowStart = performance.now();
    if (nowStart - lastDecodeStartRef.current < DECODE_COOLDOWN_MS) {
      return;
    }
    lastDecodeStartRef.current = nowStart;

    cancelAnimation();
    const targetChars = text.split("");
    const total = targetChars.length;
    if (total === 0) {
      setDisplayChars(null);
      return;
    }

    const startTime = nowStart;
    let lastScrambleAt = 0;
    let prevResolvedCount = -1;
    const waveSize = Math.max(2, Math.ceil(total * 0.16));
    let currentGlyphs = targetChars.map((ch) =>
      isFixedChar(ch)
        ? ch
        : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
    );

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / DURATION_MS);
      const resolvedCount = Math.floor(progress * total);

      if (progress >= 1) {
        rafRef.current = 0;
        setDisplayChars(null);
        return;
      }

      let glyphsChanged = prevResolvedCount === -1;
      if (now - lastScrambleAt >= SCRAMBLE_TICK_MS) {
        lastScrambleAt = now;
        currentGlyphs = targetChars.map((ch, idx) => {
          if (idx < resolvedCount || isFixedChar(ch)) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        });
        glyphsChanged = true;
      }

      if (glyphsChanged || resolvedCount !== prevResolvedCount) {
        prevResolvedCount = resolvedCount;
        const nextDisplay: DisplayChar[] = targetChars.map((ch, idx) => {
          if (idx < resolvedCount || isFixedChar(ch)) {
            return { char: ch, accent: false };
          }
          return {
            char: currentGlyphs[idx],
            accent: idx < resolvedCount + waveSize,
          };
        });
        setDisplayChars(nextDisplay);
      }

      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [text, prefersReducedMotion, cancelAnimation]);

  useEffect(() => {
    hasViewedRef.current = false;
    lastDecodeStartRef.current = 0;
    cancelAnimation();
    setDisplayChars(null);
    return cancelAnimation;
  }, [text, cancelAnimation]);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;
    if (trigger !== "view" && trigger !== "both") return undefined;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !hasViewedRef.current) {
          hasViewedRef.current = true;
          startDecode();
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [trigger, prefersReducedMotion, startDecode]);

  const staticLines = hasExplicitLines ? text.split("\n") : null;

  if (prefersReducedMotion) {
    return (
      <span className={outerClassName}>
        {staticLines
          ? staticLines.map((line, lineIdx) => (
              <span key={lineIdx} className="block whitespace-nowrap">
                {line}
              </span>
            ))
          : text}
      </span>
    );
  }

  const handleMouseEnter = () => {
    if (trigger === "hover" || trigger === "both") {
      startDecode();
    }
  };

  return (
    <span
      ref={containerRef}
      aria-label={text}
      onMouseEnter={handleMouseEnter}
      className={outerClassName}
    >
      {displayChars ? (
        <span aria-hidden="true">
          {hasExplicitLines
            ? splitDisplayLines(displayChars).map((line, lineIdx) => (
                <span key={lineIdx} className="block whitespace-nowrap">
                  {line.map((item, charIdx) => (
                    <span
                      key={charIdx}
                      style={item.accent ? { color: accentColor } : undefined}
                    >
                      {item.char}
                    </span>
                  ))}
                </span>
              ))
            : displayChars.map((item, idx) => (
                <span
                  key={idx}
                  style={item.accent ? { color: accentColor } : undefined}
                >
                  {item.char}
                </span>
              ))}
        </span>
      ) : (
        <span aria-hidden="true">
          {staticLines
            ? staticLines.map((line, lineIdx) => (
                <span key={lineIdx} className="block whitespace-nowrap">
                  {line}
                </span>
              ))
            : text}
        </span>
      )}
    </span>
  );
};
