import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import { config } from "../../constants/config";
import { useExperienceControls } from "../../context/ExperienceContext";

let hasShownPreloader = false;

const REDUCED_MOTION_FADE_IN_MS = 120;
const REDUCED_MOTION_HOLD_MS = 140;
const REDUCED_MOTION_FADE_OUT_MS = 200;
const DRAW_START_DELAY_MS = 150;
const CENTER_DRAW_DURATION_MS = 1750;
const FLIP_GLIDE_MS = 750;
const HAT_CROSSFADE_MS = 150;
const HARD_CAP_MS = 2800;
const SKIP_REVEAL_MS = 500;
const CENTER_HAT_PX_DESKTOP = 160;
const HAT_VIS_LEFT = 0.04;
const HAT_VIS_RIGHT = 0.981;
const HAT_VIS_BOTTOM = 0.824;
const HAT_VIS_SPAN_X = HAT_VIS_RIGHT - HAT_VIS_LEFT;

const HERO_LOCKUP_BASE_CLASSES =
  "font-display uppercase tracking-[-0.03em] text-[26px] font-black leading-[32px] xs:text-[32px] xs:leading-[38px] sm:text-[52px] sm:leading-[60px] lg:text-[62px] lg:leading-[70px] whitespace-nowrap";

const GLYPH_INDICES = [0, 1, 2, 3] as const;
const AMBER_STROKE = "#FF7A1A";
const GUIDE_STROKE = "rgba(232, 184, 109, 0.2)";

const getStageIndex = (progress: number) => {
  if (progress < 25) return 0;
  if (progress < 50) return 1;
  if (progress < 75) return 2;
  return 3;
};

const nameParts = config.hero.name.trim().split(/\s+/);
const HI_WORD = "HI, I'M";
const FIRST_WORD = (nameParts[0] || "Raghvendra").toUpperCase();
const LAST_WORD = (nameParts.slice(1).join(" ") || "Singh").toUpperCase();
const HI_CHARS = HI_WORD.split("");
const FIRST_CHARS = FIRST_WORD.split("");
const LAST_CHARS = LAST_WORD.split("");

interface FlipPose {
  x: number;
  y: number;
  scale: number;
}

interface DualFlipPoses {
  hatBoxSize: number;
  loaderTop: number;
  hat: { start: FlipPose; end: FlipPose };
  hi: { start: FlipPose; end: FlipPose };
  first: { start: FlipPose; end: FlipPose };
  last: { start: FlipPose; end: FlipPose };
}

const CircleGlyph = () => (
  <motion.svg
    key="glyph-circle"
    viewBox="0 0 100 100"
    className="h-[58px] w-[58px] overflow-visible sm:h-[68px] sm:w-[68px]"
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1, transition: { duration: 0.1 } }}
    exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.07 } }}
  >
    <circle
      cx="50"
      cy="50"
      r="30"
      stroke={GUIDE_STROKE}
      strokeWidth="1.2"
      fill="none"
    />
    <motion.g
      style={{ transformOrigin: "50px 50px" }}
      initial={{ rotate: -90, scale: 0.92 }}
      animate={{ rotate: 90, scale: [0.92, 1.04, 1] }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.circle
        cx="50"
        cy="50"
        r="30"
        stroke={AMBER_STROKE}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      />
    </motion.g>
    <motion.g
      style={{ transformOrigin: "50px 50px" }}
      initial={{ rotate: -90, opacity: 0.4 }}
      animate={{ rotate: 270, opacity: [0.4, 1, 0.9] }}
      transition={{ duration: 0.36, ease: "easeOut" }}
    >
      <circle cx="80" cy="50" r="3.1" fill="#F5F0E6" />
    </motion.g>
  </motion.svg>
);

const TriangleGlyph = () => {
  const vertices: Array<[number, number]> = [
    [50, 17],
    [79, 67],
    [21, 67],
  ];
  return (
    <motion.svg
      key="glyph-triangle"
      viewBox="0 0 100 100"
      className="h-[58px] w-[58px] overflow-visible sm:h-[68px] sm:w-[68px]"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 0.1 } }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.07 } }}
    >
      <path
        d="M 50 17 L 79 67 L 21 67 Z"
        stroke={GUIDE_STROKE}
        strokeWidth="1.2"
        strokeLinejoin="round"
        fill="none"
      />
      <motion.g
        style={{ transformOrigin: "50px 50px" }}
        initial={{ rotate: -32, scale: 0.84 }}
        animate={{ rotate: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.path
          d="M 50 17 L 79 67 L 21 67 Z"
          stroke={AMBER_STROKE}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
        />
        {vertices.map(([vx, vy], idx) => (
          <motion.circle
            key={idx}
            cx={vx}
            cy={vy}
            r="2.6"
            fill="#FF7A1A"
            style={{ transformOrigin: `${vx}px ${vy}px` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.45, 1], opacity: [0, 1, 0.9] }}
            transition={{ delay: 0.12 + idx * 0.04, duration: 0.2 }}
          />
        ))}
      </motion.g>
    </motion.svg>
  );
};

const StarGlyph = () => (
  <motion.svg
    key="glyph-star"
    viewBox="0 0 100 100"
    className="h-[58px] w-[58px] overflow-visible sm:h-[68px] sm:w-[68px]"
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1, transition: { duration: 0.1 } }}
    exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.07 } }}
  >
    <path
      d="M 50 17 L 57.9 39.1 L 81.4 39.8 L 62.8 54.2 L 69.4 76.7 L 50 63.5 L 30.6 76.7 L 37.2 54.2 L 18.6 39.8 L 42.1 39.1 Z"
      stroke={GUIDE_STROKE}
      strokeWidth="1.2"
      strokeLinejoin="round"
      fill="none"
    />
    <motion.g
      style={{ transformOrigin: "50px 50px" }}
      initial={{ rotate: -40, scale: 0.82 }}
      animate={{ rotate: 0, scale: [0.82, 1.08, 1] }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.path
        d="M 50 17 L 57.9 39.1 L 81.4 39.8 L 62.8 54.2 L 69.4 76.7 L 50 63.5 L 30.6 76.7 L 37.2 54.2 L 18.6 39.8 L 42.1 39.1 Z"
        stroke={AMBER_STROKE}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      />
      <motion.g
        style={{ transformOrigin: "50px 50px" }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: [0.3, 1.15, 0.65], opacity: [0, 0.95, 0.35] }}
        transition={{ delay: 0.1, duration: 0.24, ease: "easeOut" }}
      >
        <line
          x1="50"
          y1="41"
          x2="50"
          y2="59"
          stroke="#F5F0E6"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <line
          x1="41"
          y1="50"
          x2="59"
          y2="50"
          stroke="#F5F0E6"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </motion.g>
    </motion.g>
  </motion.svg>
);

const UmbrellaGlyph = () => {
  const accentNodes: Array<[number, number]> = [
    [50, 15],
    [18, 52],
    [82, 52],
    [64, 74],
  ];
  const raindrops = [
    { x1: 23, y1: 18, x2: 19, y2: 26, delay: 0 },
    { x1: 77, y1: 16, x2: 73, y2: 24, delay: 0.1 },
    { x1: 84, y1: 31, x2: 80, y2: 39, delay: 0.2 },
  ];
  return (
    <motion.svg
      key="glyph-umbrella"
      viewBox="0 0 100 100"
      className="h-[58px] w-[58px] overflow-visible sm:h-[68px] sm:w-[68px]"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1, transition: { duration: 0.1 } }}
      exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.07 } }}
    >
      <path
        d="M 18 52 A 32 32 0 0 1 82 52 Q 74 44 66 52 Q 58 44 50 52 Q 42 44 34 52 Q 26 44 18 52 Z"
        stroke={GUIDE_STROKE}
        strokeWidth="1.2"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M 50 15 L 50 20 M 50 48 L 50 74 A 7 7 0 0 0 64 74"
        stroke={GUIDE_STROKE}
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
      <motion.g
        style={{ transformOrigin: "50px 50px" }}
        initial={{ rotate: -28, scale: 0.82 }}
        animate={{ rotate: [0, 5, 0], scale: [0.82, 1.07, 1] }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.g
          style={{ transformOrigin: "50px 44px" }}
          initial={{ scaleX: 0.65 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.path
            d="M 18 52 A 32 32 0 0 1 82 52 Q 74 44 66 52 Q 58 44 50 52 Q 42 44 34 52 Q 26 44 18 52 Z"
            stroke={AMBER_STROKE}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          />
        </motion.g>
        <motion.path
          d="M 50 15 L 50 20 M 50 48 L 50 74 A 7 7 0 0 0 64 74"
          stroke={AMBER_STROKE}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.26, delay: 0.05, ease: "easeOut" }}
        />
        {accentNodes.map(([nx, ny], idx) => (
          <motion.circle
            key={idx}
            cx={nx}
            cy={ny}
            r="2.4"
            fill={idx === 0 ? "#F5F0E6" : "#FF7A1A"}
            style={{ transformOrigin: `${nx}px ${ny}px` }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.4, 1], opacity: [0, 1, 0.9] }}
            transition={{ delay: 0.14 + idx * 0.035, duration: 0.2 }}
          />
        ))}
      </motion.g>
      {raindrops.map((drop, idx) => (
        <motion.line
          key={idx}
          x1={drop.x1}
          y1={drop.y1}
          x2={drop.x2}
          y2={drop.y2}
          stroke="rgba(232, 184, 109, 0.7)"
          strokeWidth="1.4"
          strokeLinecap="round"
          initial={{ y: -6, opacity: 0 }}
          animate={{ y: [-6, 10], opacity: [0, 1, 0] }}
          transition={{
            duration: 0.4,
            delay: drop.delay,
            repeat: Infinity,
            ease: "linear",
          }}
        />
      ))}
    </motion.svg>
  );
};

const MiniGlyphIcon = ({
  index,
  active,
  completed,
}: {
  index: number;
  active: boolean;
  completed: boolean;
}) => {
  const stroke = active || completed ? "#FF7A1A" : "rgba(232, 184, 109, 0.35)";
  return (
    <motion.div
      animate={{ scale: active ? [1, 1.28, 1] : 1 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="flex h-5 w-5 items-center justify-center sm:h-6 sm:w-6"
    >
      <svg viewBox="0 0 100 100" className="h-3.5 w-3.5 overflow-visible sm:h-4 sm:w-4">
        {index === 0 && (
          <circle
            cx="50"
            cy="50"
            r="30"
            stroke={stroke}
            strokeWidth="6"
            fill="none"
          />
        )}
        {index === 1 && (
          <path
            d="M 50 17 L 79 67 L 21 67 Z"
            stroke={stroke}
            strokeWidth="6"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        {index === 2 && (
          <path
            d="M 50 17 L 57.9 39.1 L 81.4 39.8 L 62.8 54.2 L 69.4 76.7 L 50 63.5 L 30.6 76.7 L 37.2 54.2 L 18.6 39.8 L 42.1 39.1 Z"
            stroke={stroke}
            strokeWidth="5.5"
            strokeLinejoin="round"
            fill="none"
          />
        )}
        {index === 3 && (
          <g>
            <path
              d="M 18 52 A 32 32 0 0 1 82 52 Q 74 44 66 52 Q 58 44 50 52 Q 42 44 34 52 Q 26 44 18 52 Z"
              stroke={stroke}
              strokeWidth="5.5"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              d="M 50 48 L 50 74 A 7 7 0 0 0 64 74"
              stroke={stroke}
              strokeWidth="5.5"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        )}
      </svg>
    </motion.div>
  );
};

const getDefaultPoses = (): DualFlipPoses => {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const isDesktop = vw >= 768;
  const hatBoxSize = isDesktop
    ? CENTER_HAT_PX_DESKTOP
    : Math.min(96, vw * 0.25);
  return {
    hatBoxSize,
    loaderTop: vh * 0.5 + (isDesktop ? 164 : 112),
    hat: {
      start: { x: (vw - hatBoxSize) / 2, y: vh * 0.5 - hatBoxSize - 24, scale: 1 },
      end: { x: 64, y: 22, scale: 40 / hatBoxSize },
    },
    hi: {
      start: { x: vw * 0.5 - 100, y: vh * 0.5 - 30, scale: 1 },
      end: { x: 112, y: 110, scale: 1 },
    },
    first: {
      start: { x: vw * 0.5 - 220, y: vh * 0.5 + 38, scale: 1 },
      end: { x: 112, y: 178, scale: 1 },
    },
    last: {
      start: { x: vw * 0.5 - 120, y: vh * 0.5 + 106, scale: 1 },
      end: { x: 112, y: 248, scale: 1 },
    },
  };
};

const SingularityPreloader = () => {
  const { classicView, prefersReducedMotion, setIntroPhase } =
    useExperienceControls();

  const [visible, setVisible] = useState(
    () =>
      typeof window !== "undefined" &&
      !classicView &&
      !hasShownPreloader &&
      !Boolean(window.location.hash)
  );
  const [drawStarted, setDrawStarted] = useState(false);
  const [gliding, setGliding] = useState(false);
  const [reducedPhase, setReducedPhase] = useState<"in" | "out">("in");
  const [showSkip, setShowSkip] = useState(false);
  const [loaderProgress, setLoaderProgress] = useState(0);
  const [poses, setPoses] = useState<DualFlipPoses>(getDefaultPoses);

  const finishRef = useRef<(() => void) | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const measurePoses = useCallback((): DualFlipPoses | null => {
    const hatTarget = document.querySelector<HTMLElement>('[data-navbar-hat="true"]');
    const hiTarget = document.querySelector<HTMLElement>('[data-hero-part="hi"]');
    const firstTarget = document.querySelector<HTMLElement>('[data-hero-part="first"]');
    const lastTarget = document.querySelector<HTMLElement>('[data-hero-part="last"]');
    if (!hatTarget || !hiTarget || !firstTarget || !lastTarget) return null;

    const hatRect = hatTarget.getBoundingClientRect();
    const hiRect = hiTarget.getBoundingClientRect();
    const firstRect = firstTarget.getBoundingClientRect();
    const lastRect = lastTarget.getBoundingClientRect();
    if (hatRect.width <= 0 || firstRect.width <= 0 || lastRect.width <= 0) return null;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isDesktop = vw >= 768;
    const desiredScale = isDesktop ? 1.08 : 0.88;
    const maxScaleByWidth =
      (vw * 0.88) / Math.max(firstRect.width, lastRect.width, hiRect.width);
    const startScale = Math.max(0.5, Math.min(desiredScale, maxScaleByWidth));

    const hiLineH = hiRect.height * startScale * 0.94;
    const firstLineH = firstRect.height * startScale * 0.94;
    const lastLineH = lastRect.height * startScale;

    const totalH = hiLineH + firstLineH + lastLineH;
    const hiTop = (vh - totalH) / 2 + (isDesktop ? 16 : 8);
    const firstTop = hiTop + hiLineH;
    const lastTop = firstTop + firstLineH;
    const lastBottom = lastTop + lastLineH;

    const hiX = (vw - hiRect.width * startScale) / 2;
    const firstX = (vw - firstRect.width * startScale) / 2;
    const lastX = (vw - lastRect.width * startScale) / 2;

    let hatBoxSize: number;
    let hatX: number;
    let hatY: number;

    if (isDesktop) {
      const clearanceToHi = 24;
      const leftOverhang = -62;
      const desiredHatVisLeft = Math.max(8, firstX - leftOverhang);
      const maxHatVisWidth = Math.max(48, hiX - clearanceToHi - desiredHatVisLeft);
      hatBoxSize = Math.min(
        CENTER_HAT_PX_DESKTOP,
        maxHatVisWidth / HAT_VIS_SPAN_X
      );
      const hatVisWidth = hatBoxSize * HAT_VIS_SPAN_X;
      const maxHatVisLeft = hiX - clearanceToHi - hatVisWidth;
      const hatVisLeft = Math.min(desiredHatVisLeft, maxHatVisLeft);
      hatX = hatVisLeft - hatBoxSize * HAT_VIS_LEFT;
      const hatVisBottom = firstTop + firstRect.height * startScale * 0.2;
      hatY = hatVisBottom - hatBoxSize * HAT_VIS_BOTTOM;
    } else {
      hatBoxSize = Math.min(96, vw * 0.25);
      hatX = (vw - hatBoxSize) / 2;
      hatY = hiTop - hatBoxSize * 0.82;
    }

    const loaderGap = isDesktop ? 36 : 28;
    const loaderHeightEstimate = isDesktop ? 160 : 148;
    const loaderTop = Math.min(
      lastBottom + loaderGap,
      Math.max(lastBottom + 16, vh - loaderHeightEstimate - 24)
    );

    const next: DualFlipPoses = {
      hatBoxSize,
      loaderTop,
      hat: {
        start: {
          x: hatX,
          y: hatY,
          scale: 1,
        },
        end: {
          x: hatRect.left,
          y: hatRect.top,
          scale: hatRect.width / hatBoxSize,
        },
      },
      hi: {
        start: {
          x: hiX,
          y: hiTop,
          scale: startScale,
        },
        end: { x: hiRect.left, y: hiRect.top, scale: 1 },
      },
      first: {
        start: {
          x: firstX,
          y: firstTop,
          scale: startScale,
        },
        end: { x: firstRect.left, y: firstRect.top, scale: 1 },
      },
      last: {
        start: {
          x: lastX,
          y: lastTop,
          scale: startScale,
        },
        end: { x: lastRect.left, y: lastRect.top, scale: 1 },
      },
    };
    setPoses(next);
    return next;
  }, []);

  const abortIfHasHash = useCallback(() => {
    if (typeof window === "undefined" || !Boolean(window.location.hash)) return false;
    const win = window as unknown as { __raghavPreloaderDone?: boolean };
    hasShownPreloader = true;
    win.__raghavPreloaderDone = true;
    setIntroPhase("done");
    window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
    setVisible(false);
    return true;
  }, [setIntroPhase]);

  useLayoutEffect(() => {
    if (!visible || prefersReducedMotion) return;
    if (abortIfHasHash()) return;
    measurePoses();
  }, [visible, prefersReducedMotion, abortIfHasHash, measurePoses]);

  useEffect(() => {
    if (!visible || prefersReducedMotion || gliding) return undefined;
    const onResize = () => {
      measurePoses();
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [visible, prefersReducedMotion, gliding, measurePoses]);

  useEffect(() => {
    if (classicView) {
      setIntroPhase("done");
      setVisible(false);
    }
  }, [classicView, setIntroPhase]);

  useEffect(() => {
    const win = window as unknown as { __raghavPreloaderDone?: boolean };
    if (!visible) {
      win.__raghavPreloaderDone = true;
      setIntroPhase("done");
      window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
      return undefined;
    }

    win.__raghavPreloaderDone = false;

    let active = true;
    let finishing = false;
    let raf1 = 0;
    let raf2 = 0;
    let progressRaf = 0;
    let startDelayTimer = 0;
    let minDurationTimer = 0;
    let glideDoneTimer = 0;
    let skipRevealTimer = 0;
    let hardCapTimer = 0;
    let fontsReady = false;
    let minElapsed = false;
    let lastStage = 0;

    const clearPending = () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (progressRaf) window.cancelAnimationFrame(progressRaf);
      raf1 = 0;
      raf2 = 0;
      progressRaf = 0;
      window.clearTimeout(startDelayTimer);
      window.clearTimeout(minDurationTimer);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(hardCapTimer);
    };

    const abortForHash = () => {
      if (!active || finishing || !Boolean(window.location.hash)) return false;
      active = false;
      clearPending();
      hasShownPreloader = true;
      win.__raghavPreloaderDone = true;
      setIntroPhase("done");
      window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
      setVisible(false);
      return true;
    };

    if (abortForHash()) {
      return undefined;
    }

    if (prefersReducedMotion) {
      hasShownPreloader = true;
      setIntroPhase("done");
      setReducedPhase("in");
      const fadeOutTimer = window.setTimeout(() => {
        setReducedPhase("out");
      }, REDUCED_MOTION_FADE_IN_MS + REDUCED_MOTION_HOLD_MS);
      const doneTimer = window.setTimeout(() => {
        win.__raghavPreloaderDone = true;
        window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
        setVisible(false);
      }, REDUCED_MOTION_FADE_IN_MS + REDUCED_MOTION_HOLD_MS + REDUCED_MOTION_FADE_OUT_MS);
      return () => {
        window.clearTimeout(fadeOutTimer);
        window.clearTimeout(doneTimer);
      };
    }

    setIntroPhase("drawing");

    const finish = () => {
      if (!active || finishing) return;
      if (abortForHash()) return;
      finishing = true;
      active = false;
      if (progressRaf) {
        window.cancelAnimationFrame(progressRaf);
        progressRaf = 0;
      }
      window.clearTimeout(startDelayTimer);
      window.clearTimeout(minDurationTimer);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(hardCapTimer);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = "scaleX(1)";
      }
      setLoaderProgress(100);
      hasShownPreloader = true;
      setShowSkip(false);
      measurePoses();
      setGliding(true);
      setIntroPhase("revealing");
      glideDoneTimer = window.setTimeout(() => {
        win.__raghavPreloaderDone = true;
        setIntroPhase("done");
        window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
        setVisible(false);
      }, FLIP_GLIDE_MS);
    };

    finishRef.current = finish;

    const tryFinish = () => {
      if (abortForHash()) return;
      if (minElapsed && fontsReady) {
        finish();
      }
    };

    skipRevealTimer = window.setTimeout(() => {
      if (active) setShowSkip(true);
    }, SKIP_REVEAL_MS);

    hardCapTimer = window.setTimeout(() => {
      fontsReady = true;
      minElapsed = true;
      finish();
    }, HARD_CAP_MS);

    const onEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finish();
      }
    };

    window.addEventListener("keydown", onEscapeKey);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!active || abortForHash()) return;
          measurePoses();
          fontsReady = true;
          tryFinish();
        })
        .catch(() => {
          if (!active || abortForHash()) return;
          fontsReady = true;
          tryFinish();
        });
    } else {
      fontsReady = true;
    }

    raf1 = window.requestAnimationFrame(() => {
      if (!active || abortForHash()) return;
      raf2 = window.requestAnimationFrame(() => {
        if (!active || abortForHash()) return;
        startDelayTimer = window.setTimeout(() => {
          if (!active || abortForHash()) return;
          measurePoses();
          setDrawStarted(true);
          const drawStartedAt = performance.now();

          const tickProgress = (now: number) => {
            if (!active || finishing) return;
            const ratio = Math.max(
              0,
              Math.min(1, (now - drawStartedAt) / CENTER_DRAW_DURATION_MS)
            );
            const pct = Math.round(ratio * 100);
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${ratio})`;
            }
            const nextStage = getStageIndex(pct);
            if (nextStage !== lastStage || pct === 100) {
              lastStage = nextStage;
              setLoaderProgress(pct);
            }
            if (ratio < 1) {
              progressRaf = window.requestAnimationFrame(tickProgress);
            }
          };

          progressRaf = window.requestAnimationFrame(tickProgress);

          minDurationTimer = window.setTimeout(() => {
            if (!active || abortForHash()) return;
            minElapsed = true;
            tryFinish();
          }, CENTER_DRAW_DURATION_MS);
        }, DRAW_START_DELAY_MS);
      });
    });

    return () => {
      active = false;
      finishRef.current = null;
      clearPending();
      window.clearTimeout(glideDoneTimer);
      window.removeEventListener("keydown", onEscapeKey);
    };
  }, [visible, prefersReducedMotion, setIntroPhase, measurePoses]);

  if (!visible) return null;

  if (prefersReducedMotion) {
    return (
      <div
        role="status"
        aria-label={config.hero.name}
        className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#09090B] px-6"
        style={{
          opacity: reducedPhase === "in" ? 1 : 0,
          transition:
            reducedPhase === "in"
              ? `opacity ${REDUCED_MOTION_FADE_IN_MS}ms ease-out`
              : `opacity ${REDUCED_MOTION_FADE_OUT_MS}ms ease-in`,
          pointerEvents: "none",
        }}
      >
        <div className="relative flex flex-col items-center">
          <div className="relative flex w-full items-end justify-center">
            <img
              src="/straw-hat.webp"
              alt=""
              className="pointer-events-none absolute -left-3 bottom-[-10px] h-24 w-24 object-contain sm:-left-6 sm:bottom-[-18px] sm:h-36 sm:w-36"
            />
            <span className={`${HERO_LOCKUP_BASE_CLASSES} text-[#F5F0E6]`}>{HI_WORD}</span>
          </div>
          <span className={`${HERO_LOCKUP_BASE_CLASSES} text-[#FF7A1A]`}>{FIRST_WORD}</span>
          <span className={`${HERO_LOCKUP_BASE_CLASSES} text-[#FF7A1A]`}>{LAST_WORD}</span>
        </div>
      </div>
    );
  }

  const stageIndex = getStageIndex(loaderProgress);
  const hatPose = gliding ? poses.hat.end : poses.hat.start;
  const hiPose = gliding ? poses.hi.end : poses.hi.start;
  const firstPose = gliding ? poses.first.end : poses.first.start;
  const lastPose = gliding ? poses.last.end : poses.last.start;
  const glideTransition = `transform ${FLIP_GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
  const hatCrossfadeDelay = FLIP_GLIDE_MS - HAT_CROSSFADE_MS;
  const hatTransition = `${glideTransition}, opacity ${HAT_CROSSFADE_MS}ms linear ${hatCrossfadeDelay}ms`;

  return (
    <div
      role="status"
      aria-label={config.hero.name}
      className="fixed inset-0 z-[70] overflow-hidden"
      style={{
        pointerEvents: gliding ? "none" : "auto",
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#09090B]"
        style={{
          opacity: gliding ? 0 : 1,
          transition: `opacity ${FLIP_GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 flex -translate-x-1/2 flex-col items-center"
        style={{
          top: `${poses.loaderTop}px`,
          opacity: gliding ? 0 : drawStarted ? 1 : 0,
          transform: gliding
            ? "translate3d(-50%, 10px, 0) scale(0.92)"
            : "translate3d(-50%, 0, 0) scale(1)",
          transition: gliding
            ? "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1), transform 360ms cubic-bezier(0.22, 1, 0.36, 1)"
            : "opacity 260ms ease-out",
          willChange: "opacity, transform",
        }}
      >
        <div className="relative flex h-[90px] w-[90px] items-center justify-center rounded-full border border-[#E8B86D]/20 bg-[#121110]/70 sm:h-[106px] sm:w-[106px]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-full bg-[#FF7A1A]/15 blur-xl"
          />
          <motion.svg
            viewBox="0 0 140 140"
            className="pointer-events-none absolute inset-0 h-full w-full"
            animate={{ rotate: 360 }}
            transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="70"
              cy="70"
              r="65"
              stroke="rgba(232, 184, 109, 0.3)"
              strokeWidth="1"
              strokeDasharray="4 6"
              fill="none"
            />
          </motion.svg>

          <AnimatePresence mode="wait">
            {drawStarted && stageIndex === 0 && <CircleGlyph key="circle" />}
            {drawStarted && stageIndex === 1 && <TriangleGlyph key="triangle" />}
            {drawStarted && stageIndex === 2 && <StarGlyph key="star" />}
            {drawStarted && stageIndex === 3 && <UmbrellaGlyph key="umbrella" />}
          </AnimatePresence>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          {GLYPH_INDICES.map((idx) => (
            <MiniGlyphIcon
              key={idx}
              index={idx}
              active={stageIndex === idx}
              completed={stageIndex > idx || loaderProgress === 100}
            />
          ))}
        </div>

        <div className="mt-2.5 h-[1px] w-44 overflow-hidden bg-[#E8B86D]/20 sm:w-56">
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left scale-x-0 bg-[#FF7A1A] will-change-transform"
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        data-preloader-hat="true"
        className="pointer-events-none fixed left-0 top-0"
        style={{
          width: `${poses.hatBoxSize}px`,
          height: `${poses.hatBoxSize}px`,
          opacity: gliding ? 0 : 1,
          transformOrigin: "left top",
          transform: `translate3d(${hatPose.x}px, ${hatPose.y}px, 0) scale(${hatPose.scale})`,
          transition: gliding ? hatTransition : "none",
          willChange: "transform, opacity",
        }}
      >
        <div
          className={
            drawStarted || gliding
              ? "intro-hat-in intro-hat-in-active h-full w-full"
              : "intro-hat-in h-full w-full"
          }
        >
          <img
            src="/straw-hat.gif"
            alt=""
            className="h-full w-full object-contain drop-shadow-[0_0_16px_rgba(255,122,26,0.35)]"
          />
        </div>
      </div>

      <div
        aria-hidden="true"
        data-preloader-part="hi"
        className={`${HERO_LOCKUP_BASE_CLASSES} pointer-events-none fixed left-0 top-0 text-[#F5F0E6]`}
        style={{
          transformOrigin: "left top",
          transform: `translate3d(${hiPose.x}px, ${hiPose.y}px, 0) scale(${hiPose.scale})`,
          transition: gliding ? glideTransition : "none",
          willChange: "transform",
        }}
      >
        {gliding
          ? HI_WORD
          : HI_CHARS.map((char, idx) => (
              <span
                key={idx}
                className={
                  drawStarted
                    ? "hero-intro-char hero-intro-char-white-active"
                    : "hero-intro-char"
                }
                style={
                  drawStarted
                    ? { animationDelay: `${idx * 42}ms` }
                    : undefined
                }
              >
                {char === " " ? "\u00A0" : char}
              </span>
            ))}
      </div>

      <div
        aria-hidden="true"
        data-preloader-part="first"
        className={`${HERO_LOCKUP_BASE_CLASSES} pointer-events-none fixed left-0 top-0 text-[#FF7A1A]`}
        style={{
          transformOrigin: "left top",
          transform: `translate3d(${firstPose.x}px, ${firstPose.y}px, 0) scale(${firstPose.scale})`,
          transition: gliding ? glideTransition : "none",
          willChange: "transform",
        }}
      >
        {gliding
          ? FIRST_WORD
          : FIRST_CHARS.map((char, idx) => (
              <span
                key={idx}
                className={
                  drawStarted
                    ? "hero-intro-char hero-intro-char-active"
                    : "hero-intro-char"
                }
                style={
                  drawStarted
                    ? { animationDelay: `${220 + idx * 62}ms` }
                    : undefined
                }
              >
                {char}
              </span>
            ))}
      </div>

      <div
        aria-hidden="true"
        data-preloader-part="last"
        className={`${HERO_LOCKUP_BASE_CLASSES} pointer-events-none fixed left-0 top-0 text-[#FF7A1A]`}
        style={{
          transformOrigin: "left top",
          transform: `translate3d(${lastPose.x}px, ${lastPose.y}px, 0) scale(${lastPose.scale})`,
          transition: gliding ? glideTransition : "none",
          willChange: "transform",
        }}
      >
        {gliding
          ? LAST_WORD
          : LAST_CHARS.map((char, idx) => (
              <span
                key={idx}
                className={
                  drawStarted
                    ? "hero-intro-char hero-intro-char-active"
                    : "hero-intro-char"
                }
                style={
                  drawStarted
                    ? { animationDelay: `${760 + idx * 72}ms` }
                    : undefined
                }
              >
                {char}
              </span>
            ))}
      </div>

      {showSkip && !gliding && (
        <button
          type="button"
          onClick={() => finishRef.current?.()}
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-4 z-20 border border-[#E8B86D]/20 bg-[#121110]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[#B8B0A4] backdrop-blur-sm transition-colors hover:border-[#FF7A1A]/70 hover:text-[#FFF8F0] sm:bottom-6 sm:right-6"
        >
          <span>SKIP</span>
          <span className="hidden md:inline"> [ESC]</span>
        </button>
      )}
    </div>
  );
};

export default SingularityPreloader;
