import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { config } from "../../constants/config";
import { useExperienceControls } from "../../context/ExperienceContext";

let hasShownPreloader = false;

const REDUCED_MOTION_FADE_IN_MS = 120;
const REDUCED_MOTION_HOLD_MS = 140;
const REDUCED_MOTION_FADE_OUT_MS = 200;
const DRAW_START_DELAY_MS = 150;
const CENTER_DRAW_DURATION_MS = 1750;
const FLIP_GLIDE_MS = 750;
const HARD_CAP_MS = 5800;
const SKIP_REVEAL_MS = 3200;

const HERO_NAME_CLASSES =
  "font-display uppercase tracking-[-0.03em] text-[#FF7A1A] text-[34px] font-black leading-[40px] xs:text-[42px] xs:leading-[48px] sm:text-[52px] sm:leading-[60px] lg:text-[62px] lg:leading-[70px] whitespace-nowrap";

const nameParts = config.hero.name.trim().split(/\s+/);
const FIRST_WORD = (nameParts[0] || "Raghvendra").toUpperCase();
const LAST_WORD = (nameParts.slice(1).join(" ") || "Singh").toUpperCase();
const FIRST_CHARS = FIRST_WORD.split("");
const LAST_CHARS = LAST_WORD.split("");

interface FlipPose {
  x: number;
  y: number;
  scale: number;
}

interface WordPoses {
  first: { start: FlipPose; end: FlipPose };
  last: { start: FlipPose; end: FlipPose };
}

const getDefaultPoses = (): WordPoses => {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  return {
    first: {
      start: { x: vw * 0.5 - 220, y: vh * 0.5 - 70, scale: 1 },
      end: { x: vw * 0.15, y: 110, scale: 1 },
    },
    last: {
      start: { x: vw * 0.5 - 120, y: vh * 0.5 + 10, scale: 1 },
      end: { x: vw * 0.15, y: 180, scale: 1 },
    },
  };
};

const SingularityPreloader = () => {
  const { classicView, prefersReducedMotion, setIntroPhase } =
    useExperienceControls();

  const [visible, setVisible] = useState(
    () => typeof window !== "undefined" && !classicView && !hasShownPreloader
  );
  const [starsReady, setStarsReady] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean((window as unknown as { __raghavStarsReady?: boolean }).__raghavStarsReady)
  );
  const [drawStarted, setDrawStarted] = useState(false);
  const [gliding, setGliding] = useState(false);
  const [reducedPhase, setReducedPhase] = useState<"in" | "out">("in");
  const [showSkip, setShowSkip] = useState(false);
  const [poses, setPoses] = useState<WordPoses>(getDefaultPoses);

  const firstRef = useRef<HTMLDivElement | null>(null);
  const lastRef = useRef<HTMLDivElement | null>(null);
  const finishRef = useRef<(() => void) | null>(null);

  const measurePoses = useCallback((): WordPoses | null => {
    const firstTarget = document.querySelector<HTMLElement>(
      '[data-hero-name="first"]'
    );
    const lastTarget = document.querySelector<HTMLElement>(
      '[data-hero-name="last"]'
    );
    if (!firstTarget || !lastTarget) return null;

    const firstRect = firstTarget.getBoundingClientRect();
    const lastRect = lastTarget.getBoundingClientRect();
    if (firstRect.width <= 0 || lastRect.width <= 0) return null;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const desiredScale = vw >= 768 ? 1.24 : 0.96;
    const maxScaleByWidth = (vw * 0.88) / Math.max(firstRect.width, lastRect.width);
    const startScale = Math.max(0.5, Math.min(desiredScale, maxScaleByWidth));

    const lineGap = firstRect.height * 0.96 * startScale;
    const totalHeight = firstRect.height * startScale + lastRect.height * startScale * 0.96;
    const blockTop = (vh - totalHeight) / 2;

    const firstStart: FlipPose = {
      x: (vw - firstRect.width * startScale) / 2,
      y: blockTop,
      scale: startScale,
    };
    const lastStart: FlipPose = {
      x: (vw - lastRect.width * startScale) / 2,
      y: blockTop + lineGap,
      scale: startScale,
    };

    const next: WordPoses = {
      first: {
        start: firstStart,
        end: { x: firstRect.left, y: firstRect.top, scale: 1 },
      },
      last: {
        start: lastStart,
        end: { x: lastRect.left, y: lastRect.top, scale: 1 },
      },
    };
    setPoses(next);
    return next;
  }, []);

  useLayoutEffect(() => {
    if (!visible || prefersReducedMotion) return;
    measurePoses();
  }, [visible, prefersReducedMotion, measurePoses]);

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
    if (starsReady || prefersReducedMotion || classicView) return undefined;
    const onStarsReady = () => setStarsReady(true);
    window.addEventListener("raghav:stars-ready", onStarsReady, { once: true });
    const fallbackTimer = window.setTimeout(() => setStarsReady(true), 1400);
    return () => {
      window.removeEventListener("raghav:stars-ready", onStarsReady);
      window.clearTimeout(fallbackTimer);
    };
  }, [starsReady, prefersReducedMotion, classicView]);

  useEffect(() => {
    const win = window as unknown as { __raghavPreloaderDone?: boolean };
    if (!visible) {
      win.__raghavPreloaderDone = true;
      setIntroPhase("done");
      window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
      return undefined;
    }

    win.__raghavPreloaderDone = false;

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

    let active = true;
    let finishing = false;
    let raf1 = 0;
    let raf2 = 0;
    let startDelayTimer = 0;
    let minDurationTimer = 0;
    let glideDoneTimer = 0;
    let fontsReady = false;
    let desktopReady = Boolean(
      (window as unknown as { __raghavHeroReady?: boolean }).__raghavHeroReady
    );
    let minElapsed = false;

    const finish = () => {
      if (!active || finishing) return;
      finishing = true;
      active = false;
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
      if (minElapsed && fontsReady && desktopReady) {
        finish();
      }
    };

    const skipRevealTimer = window.setTimeout(() => {
      if (active) setShowSkip(true);
    }, SKIP_REVEAL_MS);

    const hardCapTimer = window.setTimeout(() => {
      fontsReady = true;
      desktopReady = true;
      minElapsed = true;
      finish();
    }, HARD_CAP_MS);

    const onEscapeKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        finish();
      }
    };

    const onDesktopReady = () => {
      if (!active) return;
      desktopReady = true;
      tryFinish();
    };

    window.addEventListener("keydown", onEscapeKey);
    window.addEventListener("raghav:hero-desktop-ready", onDesktopReady);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!active) return;
          measurePoses();
          fontsReady = true;
          tryFinish();
        })
        .catch(() => {
          if (!active) return;
          fontsReady = true;
          tryFinish();
        });
    } else {
      fontsReady = true;
    }

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        startDelayTimer = window.setTimeout(() => {
          if (!active) return;
          measurePoses();
          (window as unknown as { __raghavSigDrawStartAt?: number }).__raghavSigDrawStartAt =
            performance.now();
          setDrawStarted(true);
          window.dispatchEvent(new CustomEvent("raghav:sig-draw-start"));
          minDurationTimer = window.setTimeout(() => {
            if (!active) return;
            minElapsed = true;
            tryFinish();
          }, CENTER_DRAW_DURATION_MS);
        }, DRAW_START_DELAY_MS);
      });
    });

    return () => {
      active = false;
      finishRef.current = null;
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(startDelayTimer);
      window.clearTimeout(minDurationTimer);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(hardCapTimer);
      window.clearTimeout(glideDoneTimer);
      window.removeEventListener("keydown", onEscapeKey);
      window.removeEventListener("raghav:hero-desktop-ready", onDesktopReady);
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
        <span className={HERO_NAME_CLASSES}>{FIRST_WORD}</span>
        <span className={HERO_NAME_CLASSES}>{LAST_WORD}</span>
      </div>
    );
  }

  const firstPose = gliding ? poses.first.end : poses.first.start;
  const lastPose = gliding ? poses.last.end : poses.last.start;
  const glideTransition = `transform ${FLIP_GLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;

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
        className="pointer-events-none absolute inset-0 bg-black"
        style={{
          opacity: starsReady || gliding ? 0 : 1,
          transition: "opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[260px] w-[min(96vw,860px)] -translate-x-1/2 -translate-y-1/2"
        style={{
          opacity: gliding ? 0 : 1,
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          background:
            "radial-gradient(ellipse 52% 48% at 50% 50%, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0.22) 55%, rgba(0, 0, 0, 0) 100%)",
        }}
      />

      <div
        ref={firstRef}
        aria-hidden="true"
        className={`${HERO_NAME_CLASSES} pointer-events-none fixed left-0 top-0`}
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
                    ? { animationDelay: `${idx * 68}ms` }
                    : undefined
                }
              >
                {char}
              </span>
            ))}
      </div>

      <div
        ref={lastRef}
        aria-hidden="true"
        className={`${HERO_NAME_CLASSES} pointer-events-none fixed left-0 top-0`}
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
                    ? { animationDelay: `${620 + idx * 78}ms` }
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
          className="fixed bottom-6 right-6 z-20 border border-[#E8B86D]/20 bg-[#121110]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[#B8B0A4] backdrop-blur-sm transition-colors hover:border-[#FF7A1A]/70 hover:text-[#FFF8F0]"
        >
          SKIP [ESC]
        </button>
      )}
    </div>
  );
};

export default SingularityPreloader;
