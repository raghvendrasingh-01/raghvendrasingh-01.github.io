import React, { useMemo } from "react";
import { motion } from "framer-motion";

import { useExperienceControls } from "../../context/ExperienceContext";

interface RollingCounterProps {
  value: number;
  suffix?: string;
  decimals?: number;
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

const DigitReel: React.FC<{ digit: number }> = ({ digit }) => {
  return (
    <span
      aria-hidden="true"
      className="relative inline-flex overflow-hidden leading-none"
    >
      <span className="invisible select-none leading-none">{digit}</span>
      <motion.span
        initial={{ y: `-${digit * 10}%` }}
        animate={{ y: `-${digit * 10}%` }}
        transition={{
          type: "spring",
          stiffness: 260,
          damping: 26,
          mass: 0.6,
        }}
        className="absolute left-0 top-0 flex w-full flex-col items-center"
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="flex h-[1em] w-full items-center justify-center leading-none"
          >
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
};

export const RollingCounter: React.FC<RollingCounterProps> = ({
  value,
  suffix = "",
  decimals,
  className = "",
}) => {
  const { prefersReducedMotion } = useExperienceControls();

  const formatted = useMemo(() => {
    const safe = Number.isFinite(value) ? value : 0;
    if (typeof decimals === "number") {
      return safe.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
    return safe.toLocaleString("en-US");
  }, [value, decimals]);

  if (prefersReducedMotion) {
    return (
      <span
        data-snapshot-text={`${formatted}${suffix}`}
        className={`inline-flex items-baseline tabular-nums ${className}`}
      >
        {formatted}
        {suffix}
      </span>
    );
  }

  const chars = formatted.split("");

  return (
    <span
      aria-label={`${formatted}${suffix}`}
      data-snapshot-text={`${formatted}${suffix}`}
      className={`inline-flex items-baseline tabular-nums ${className}`}
    >
      {chars.map((char, idx) => {
        const key = `pos-${chars.length - 1 - idx}`;
        if (/^\d$/.test(char)) {
          return <DigitReel key={key} digit={Number(char)} />;
        }
        return (
          <span key={key} aria-hidden="true" className="leading-none">
            {char}
          </span>
        );
      })}
      {suffix && (
        <span aria-hidden="true" className="leading-none">
          {suffix}
        </span>
      )}
    </span>
  );
};
