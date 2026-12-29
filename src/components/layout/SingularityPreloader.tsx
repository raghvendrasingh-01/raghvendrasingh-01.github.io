import { useCallback, useEffect, useLayoutEffect, useState, useRef } from "react";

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
const HARD_CAP_MS = 5800;
const SKIP_REVEAL_MS = 3200;
const CENTER_HAT_PX_DESKTOP = 160;
const CENTER_HAT_PX_MOBILE = 115;
const HAT_VIS_LEFT = 0.04;
const HAT_VIS_RIGHT = 0.981;
const HAT_VIS_BOTTOM = 0.824;
const HAT_VIS_SPAN_X = HAT_VIS_RIGHT - HAT_VIS_LEFT;

const HERO_LOCKUP_BASE_CLASSES =
  "font-display uppercase tracking-[-0.03em] text-[34px] font-black leading-[40px] xs:text-[42px] xs:leading-[48px] sm:text-[52px] sm:leading-[60px] lg:text-[62px] lg:leading-[70px] whitespace-nowrap";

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
  hat: { start: FlipPose; end: FlipPose };
  hi: { start: FlipPose; end: FlipPose };
  first: { start: FlipPose; end: FlipPose };
  last: { start: FlipPose; end: FlipPose };
}

const getDefaultPoses = (): DualFlipPoses => {
  const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
  const vh = typeof window !== "undefined" ? window.innerHeight : 900;
  const isDesktop = vw >= 768;
  const hatBoxSize = isDesktop ? CENTER_HAT_PX_DESKTOP : CENTER_HAT_PX_MOBILE;
  return {
    hatBoxSize,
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
      window.scrollY <= 80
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
  const [poses, setPoses] = useState<DualFlipPoses>(getDefaultPoses);

  const finishRef = useRef<(() => void) | null>(null);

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
    const maxScaleByWidth = (vw * 0.88) / Math.max(firstRect.width, lastRect.width, hiRect.width);
    const startScale = Math.max(0.5, Math.min(desiredScale, maxScaleByWidth));

    const hiLineH = hiRect.height * startScale * 0.94;
    const firstLineH = firstRect.height * startScale * 0.94;
    const lastLineH = lastRect.height * startScale;

    const totalH = hiLineH + firstLineH + lastLineH;
    const hiTop = (vh - totalH) / 2 + (isDesktop ? 16 : 8);
    const firstTop = hiTop + hiLineH;
    const lastTop = firstTop + firstLineH;

    const hiX = (vw - hiRect.width * startScale) / 2;
    const firstX = (vw - firstRect.width * startScale) / 2;
    const lastX = (vw - lastRect.width * startScale) / 2;

    const rawHatBox = isDesktop ? CENTER_HAT_PX_DESKTOP : CENTER_HAT_PX_MOBILE;
    const clearanceToHi = isDesktop ? 24 : 6;
    const leftOverhang = isDesktop ? -62 : 0;
    const desiredHatVisLeft = Math.max(8, firstX - leftOverhang);
    const maxHatVisWidth = Math.max(48, hiX - clearanceToHi - desiredHatVisLeft);
    const hatBoxSize = Math.min(rawHatBox, maxHatVisWidth / HAT_VIS_SPAN_X);
    const hatVisWidth = hatBoxSize * HAT_VIS_SPAN_X;
    const maxHatVisLeft = hiX - clearanceToHi - hatVisWidth;
    const hatVisLeft = Math.min(desiredHatVisLeft, maxHatVisLeft);
    const hatX = hatVisLeft - hatBoxSize * HAT_VIS_LEFT;
    const hatVisBottom = firstTop + firstRect.height * startScale * 0.2;
    const hatY = hatVisBottom - hatBoxSize * HAT_VIS_BOTTOM;

    const next: DualFlipPoses = {
      hatBoxSize,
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

  const abortIfScrolled = useCallback(() => {
    if (typeof window === "undefined" || window.scrollY <= 80) return false;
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
    if (abortIfScrolled()) return;
    measurePoses();
  }, [visible, prefersReducedMotion, abortIfScrolled, measurePoses]);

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

    let active = true;
    let finishing = false;
    let raf1 = 0;
    let raf2 = 0;
    let startDelayTimer = 0;
    let minDurationTimer = 0;
    let glideDoneTimer = 0;
    let skipRevealTimer = 0;
    let hardCapTimer = 0;
    let fontsReady = false;
    let desktopReady = Boolean(
      (window as unknown as { __raghavHeroReady?: boolean }).__raghavHeroReady
    );
    let minElapsed = false;

    const clearPending = () => {
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      raf1 = 0;
      raf2 = 0;
      window.clearTimeout(startDelayTimer);
      window.clearTimeout(minDurationTimer);
      window.clearTimeout(skipRevealTimer);
      window.clearTimeout(hardCapTimer);
    };

    const onScroll = () => {
      if (!active || finishing) return;
      abortForScroll();
    };

    const abortForScroll = () => {
      if (!active || finishing || window.scrollY <= 80) return false;
      active = false;
      clearPending();
      window.removeEventListener("scroll", onScroll);
      hasShownPreloader = true;
      win.__raghavPreloaderDone = true;
      setIntroPhase("done");
      window.dispatchEvent(new CustomEvent("raghav:preloader-done"));
      setVisible(false);
      return true;
    };

    if (abortForScroll()) {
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
      if (abortForScroll()) return;
      finishing = true;
      active = false;
      window.removeEventListener("scroll", onScroll);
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
      if (abortForScroll()) return;
      if (minElapsed && fontsReady && desktopReady) {
        finish();
      }
    };

    skipRevealTimer = window.setTimeout(() => {
      if (active) setShowSkip(true);
    }, SKIP_REVEAL_MS);

    hardCapTimer = window.setTimeout(() => {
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

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onEscapeKey);
    window.addEventListener("raghav:hero-desktop-ready", onDesktopReady);

    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready
        .then(() => {
          if (!active || abortForScroll()) return;
          measurePoses();
          fontsReady = true;
          tryFinish();
        })
        .catch(() => {
          if (!active || abortForScroll()) return;
          fontsReady = true;
          tryFinish();
        });
    } else {
      fontsReady = true;
    }

    raf1 = window.requestAnimationFrame(() => {
      if (!active || abortForScroll()) return;
      raf2 = window.requestAnimationFrame(() => {
        if (!active || abortForScroll()) return;
        startDelayTimer = window.setTimeout(() => {
          if (!active || abortForScroll()) return;
          measurePoses();
          (window as unknown as { __raghavSigDrawStartAt?: number }).__raghavSigDrawStartAt =
            performance.now();
          setDrawStarted(true);
          window.dispatchEvent(new CustomEvent("raghav:sig-draw-start"));
          minDurationTimer = window.setTimeout(() => {
            if (!active || abortForScroll()) return;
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
      window.removeEventListener("scroll", onScroll);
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

  const isAtTop = typeof window === "undefined" || window.scrollY <= 80;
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
        className="pointer-events-none absolute inset-0 bg-black"
        style={{
          opacity: isAtTop && (!drawStarted || !starsReady) && !gliding ? 1 : 0,
          transition: "opacity 420ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[460px] w-[min(96vw,860px)] -translate-x-1/2 -translate-y-1/2"
        style={{
          opacity: gliding ? 0 : 1,
          transition: "opacity 320ms cubic-bezier(0.22, 1, 0.36, 1)",
          background:
            "radial-gradient(ellipse 52% 48% at 50% 50%, rgba(0, 0, 0, 0.42) 0%, rgba(0, 0, 0, 0.22) 55%, rgba(0, 0, 0, 0) 100%)",
        }}
      />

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
          className="fixed bottom-6 right-6 z-20 border border-[#E8B86D]/20 bg-[#121110]/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.22em] text-[#B8B0A4] backdrop-blur-sm transition-colors hover:border-[#FF7A1A]/70 hover:text-[#FFF8F0]"
        >
          SKIP [ESC]
        </button>
      )}
    </div>
  );
};

export default SingularityPreloader;
