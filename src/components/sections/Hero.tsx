import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useNavigate } from "react-router-dom";

import { styles } from "../../constants/styles";
import { ComputersCanvas } from "../canvas";
import { ARENA_CONFIG, liveApps } from "../../constants";
import { CGPA, config } from "../../constants/config";
import { useExperienceControls } from "../../context/ExperienceContext";
import { playClickChime, playHoverTick } from "../../utils/sound";

const FALLBACK_CP_SOLVED =
  ARENA_CONFIG.leetcode.totalSolved + ARENA_CONFIG.codeforces.totalSolved;

const Hero = () => {
  const heroRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();
  const [cpSolved, setCpSolved] = useState(FALLBACK_CP_SOLVED);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/data/arena-stats.json", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const lc = data?.leetcode?.totalSolved;
        const cf = data?.codeforces?.totalSolved;
        if (typeof lc === "number" && typeof cf === "number") {
          setCpSolved(lc + cf);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  const {
    classicView,
    prefersReducedMotion,
    isMobile,
    toggleClassicView,
    screenFocused,
    setScreenFocused,
    requestOpenTerminal,
    jumpToStage,
    introPhase,
  } = useExperienceControls();

  const introHidden = introPhase === "drawing";
  const heroNameHidden = introPhase !== "done";
  const nameParts = config.hero.name.trim().split(/\s+/);
  const firstName = nameParts[0] || "Raghvendra";
  const lastName = nameParts.slice(1).join(" ") || "Singh";
  const spatialPinned = !classicView && !prefersReducedMotion && !isMobile;

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const copyOpacity = useTransform(scrollYProgress, [0, 0.22], [1, 0]);
  const copyScale = useTransform(scrollYProgress, [0, 0.22], [1, 1.16]);
  const scrollHintOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0]);
  const stageOpacity = useTransform(scrollYProgress, [0.02, 0.38], [1, 0]);
  const stageScale = useTransform(scrollYProgress, [0, 0.38], [1, 1.12]);
  const stagePointerEvents = useTransform(scrollYProgress, (v) =>
    v >= 0.36 ? "none" : "auto"
  );
  const mobileReduced = isMobile && (classicView || prefersReducedMotion);

  const handleLaunchTarget = (target: string) => {
    if (/^https?:\/\//i.test(target)) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }
    navigate(target);
  };

  const heroIntroBlock = (
    <div
      className={`flex flex-row items-start gap-4 transition-all duration-300 sm:gap-5 ${
        screenFocused
          ? "pointer-events-none -translate-y-6 scale-95 opacity-0"
          : "opacity-100"
      }`}
      style={
        introPhase === "done"
          ? undefined
          : { pointerEvents: introHidden ? "none" : undefined }
      }
    >
      <div
        className="mt-3 flex flex-col items-center justify-center"
        style={
          introPhase === "done"
            ? undefined
            : {
                opacity: introHidden ? 0 : 1,
                transform: introHidden
                  ? "translate3d(0, 14px, 0)"
                  : "translate3d(0, 0, 0)",
                transition: introHidden
                  ? "none"
                  : "opacity 560ms cubic-bezier(0.22, 1, 0.36, 1) 140ms, transform 620ms cubic-bezier(0.22, 1, 0.36, 1) 140ms",
              }
        }
      >
        <div className="h-4 w-4 rounded-full bg-[#FF7A1A] shadow-[0_0_16px_#FF7A1A] sm:h-5 sm:w-5" />
        <div className="violet-gradient h-28 w-1 sm:h-48" />
      </div>

      <div className="min-w-0 max-w-3xl">
        <h1
          data-hero-lockup="true"
          className="font-display uppercase tracking-[-0.03em] text-[#F5F0E6] mt-1 text-[26px] font-black leading-[32px] xs:text-[32px] xs:leading-[38px] sm:text-[52px] sm:leading-[60px] lg:text-[62px] lg:leading-[70px]"
          style={heroNameHidden ? { opacity: 0 } : undefined}
        >
          <span data-hero-part="hi" className="inline-block">
            Hi, I&apos;m
          </span>{" "}
          <span className="text-[#FF7A1A]">
            <span data-hero-part="first" className="inline-block">
              {firstName}
            </span>{" "}
            <span data-hero-part="last" className="inline-block">
              {lastName}
            </span>
          </span>
        </h1>
        <p
          className="font-sans text-[#D6CFC2] mt-2 text-[14px] font-medium leading-[22px] xs:text-[16px] sm:text-[19px] sm:leading-[27px] lg:text-[22px] lg:leading-[30px]"
          style={
            introPhase === "done"
              ? undefined
              : {
                  opacity: introHidden ? 0 : 1,
                  transform: introHidden
                    ? "translate3d(0, 14px, 0)"
                    : "translate3d(0, 0, 0)",
                  transition: introHidden
                    ? "none"
                    : "opacity 560ms cubic-bezier(0.22, 1, 0.36, 1) 210ms, transform 620ms cubic-bezier(0.22, 1, 0.36, 1) 210ms",
                }
          }
        >
          {config.hero.p[0]} <br className="hidden sm:block" />
          {config.hero.p[1]}
        </p>

        <p
          className="mt-2 font-mono text-[10.5px] font-medium tracking-wide text-[#E8B86D]/90 sm:text-xs"
          style={
            introPhase === "done"
              ? undefined
              : {
                  opacity: introHidden ? 0 : 1,
                  transform: introHidden
                    ? "translate3d(0, 12px, 0)"
                    : "translate3d(0, 0, 0)",
                  transition: introHidden
                    ? "none"
                    : "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1) 250ms, transform 560ms cubic-bezier(0.22, 1, 0.36, 1) 250ms",
                }
          }
        >
          IIIT Bhubaneswar · {CGPA} CGPA · Open Source · {cpSolved}+ CP
        </p>

        <div
          className={`mt-3.5 flex flex-wrap items-center gap-2 sm:mt-4 sm:gap-2.5 ${
            screenFocused || introHidden ? "pointer-events-none" : "pointer-events-auto"
          }`}
          style={
            introPhase === "done"
              ? undefined
              : {
                  opacity: introHidden ? 0 : 1,
                  transform: introHidden
                    ? "translate3d(0, 12px, 0)"
                    : "translate3d(0, 0, 0)",
                  transition: introHidden
                    ? "none"
                    : "opacity 520ms cubic-bezier(0.22, 1, 0.36, 1) 290ms, transform 560ms cubic-bezier(0.22, 1, 0.36, 1) 290ms",
                }
          }
        >
          <button
            type="button"
            data-cursor-label="Arcade"
            onMouseEnter={() => playHoverTick()}
            onClick={() => jumpToStage("projects")}
            className={
              prefersReducedMotion
                ? "cursor-target inline-flex items-center justify-center rounded-full border border-[#FF7A1A] bg-[#09090B] px-4 py-1.5 text-xs font-semibold text-[#F5F0E6] shadow-[0_0_20px_rgba(255,122,26,0.28)] transition hover:bg-[#121110] hover:shadow-[0_0_28px_rgba(255,122,26,0.45)]"
                : "cursor-target group relative inline-flex items-center justify-center overflow-hidden rounded-full bg-[#E8B86D]/25 p-[1.5px] shadow-[0_0_20px_rgba(255,122,26,0.24)] transition-shadow duration-300 hover:shadow-[0_0_30px_rgba(255,122,26,0.48)]"
            }
          >
            {!prefersReducedMotion && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[220%] animate-shimmer-spin"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0deg 250deg, #FF7A1A 295deg, #E8B86D 335deg, transparent 360deg)",
                }}
              />
            )}
            <span
              className={
                prefersReducedMotion
                  ? "inline-flex items-center gap-1.5"
                  : "relative z-10 inline-flex items-center gap-1.5 rounded-full bg-[#09090B] px-4 py-1.5 text-xs font-semibold text-[#F5F0E6] transition-colors duration-200 group-hover:bg-[#121110]"
              }
            >
              Explore 5 Live Apps →
            </span>
          </button>

          <button
            type="button"
            data-cursor-label={screenFocused ? "Reset" : "Terminal"}
            onMouseEnter={() => playHoverTick()}
            onClick={() => {
              playClickChime();
              if (screenFocused) {
                setScreenFocused(false);
              } else {
                requestOpenTerminal();
              }
            }}
            className="cursor-target hidden rounded-full border border-[#E8B86D]/25 bg-[#121110]/85 px-4 py-1.5 font-mono text-xs font-semibold text-[#F5F0E6] backdrop-blur-md transition hover:border-[#FF7A1A] sm:inline-flex"
          >
            {screenFocused
              ? "Release 3D Monitor"
              : "Use 3D Monitor Terminal"}
          </button>

          <button
            type="button"
            data-cursor-label={classicView ? "3D Mode" : "Classic"}
            onMouseEnter={() => playHoverTick()}
            onClick={() => {
              playClickChime();
              toggleClassicView();
            }}
            className="cursor-target hidden rounded-full border border-[#E8B86D]/25 bg-[#121110]/85 px-3.5 py-1.5 font-mono text-xs font-medium text-[#F5F0E6] backdrop-blur-md transition hover:border-[#FF7A1A] md:inline-flex"
          >
            {classicView ? "Switch to 3D Journey" : "Skip to Classic View"}
          </button>
        </div>
      </div>
    </div>
  );

  const stageEnterStyle =
    introPhase === "done"
      ? undefined
      : {
          opacity: introHidden ? 0 : 1,
          transform: introHidden
            ? "translate3d(0, 28px, 0) scale(0.965)"
            : "translate3d(0, 0, 0) scale(1)",
          transition: introHidden
            ? "none"
            : "opacity 720ms cubic-bezier(0.22, 1, 0.36, 1), transform 780ms cubic-bezier(0.22, 1, 0.36, 1)",
          pointerEvents: introHidden ? ("none" as const) : ("auto" as const),
        };

  if (isMobile) {
    return (
      <section
        id="hero"
        ref={heroRef}
        className="relative mx-auto flex min-h-[100dvh] w-full flex-col justify-between pt-20 pb-[calc(5.25rem+env(safe-area-inset-bottom))]"
      >
        <div
          className={`pointer-events-none relative z-20 mx-auto w-full max-w-7xl ${styles.paddingX} flex flex-row items-start gap-4 transition-all duration-300`}
        >
          {heroIntroBlock}
        </div>

        <div
          className={
            mobileReduced
              ? "mt-4 w-full shrink-0"
              : "h-[240px] w-full shrink-0 xs:h-[270px]"
          }
          style={stageEnterStyle}
        >
          <ComputersCanvas />
        </div>

        {!mobileReduced && (
          <div
            className="pointer-events-auto relative z-20 mx-4 mt-2 rounded-xl border border-[#E8B86D]/25 bg-[#121110]/95 p-2.5"
            style={stageEnterStyle}
          >
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold tracking-wider text-[#E8B86D]">
                RAGHAV-OS // QUICK LAUNCH
              </span>
              <span className="font-mono text-[10px] text-[#A8A29E]">
                5 Live Apps
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {liveApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => {
                    playClickChime();
                    handleLaunchTarget(app.liveUrl);
                  }}
                  className="cursor-target rounded-lg border border-[#E8B86D]/20 bg-[#1A1816] px-2 py-1 text-left transition hover:border-[#FF7A1A] active:scale-95"
                >
                  <div className="truncate font-mono text-[11px] font-semibold text-[#F5F0E6]">
                    {app.command}
                  </div>
                  <div className="truncate text-[9px] text-[#A8A29E]">
                    {app.badge}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      id="hero"
      ref={heroRef}
      className={
        spatialPinned
          ? "relative mx-auto h-[180vh] w-full"
          : "relative mx-auto h-[100dvh] w-full overflow-hidden"
      }
    >
      <motion.div
        style={
          spatialPinned
            ? {
                opacity: stageOpacity,
                scale: stageScale,
                transformOrigin: "center center",
                pointerEvents: stagePointerEvents,
              }
            : {
                opacity: 1,
                scale: 1,
                pointerEvents: "auto",
              }
        }
        className={
          spatialPinned
            ? "sticky top-0 h-[100dvh] w-full overflow-hidden"
            : "relative h-[100dvh] w-full overflow-hidden"
        }
      >
        <motion.div
          style={
            spatialPinned
              ? { opacity: copyOpacity, scale: copyScale }
              : { opacity: 1, scale: 1 }
          }
          className={`pointer-events-none absolute inset-0 top-[76px] z-20 mx-auto max-w-7xl ${styles.paddingX} flex flex-row items-start gap-4 transition-all duration-300 sm:top-[82px] sm:gap-5`}
        >
          {heroIntroBlock}
        </motion.div>

        <div className="h-full w-full" style={stageEnterStyle}>
          <ComputersCanvas />
        </div>

        <motion.div
          style={spatialPinned ? { opacity: scrollHintOpacity } : { opacity: 1 }}
          className={`pointer-events-none absolute bottom-5 z-20 hidden w-full items-center justify-center sm:flex ${
            screenFocused ? "opacity-0" : "opacity-100"
          }`}
        >
          <button
            type="button"
            aria-label="Scroll to Overview"
            data-cursor-label="Scroll"
            onClick={() => jumpToStage("about")}
            className={`cursor-target rounded-3xl bg-transparent ${
              screenFocused || introHidden
                ? "pointer-events-none"
                : "pointer-events-auto cursor-pointer"
            }`}
            style={
              introPhase === "done"
                ? undefined
                : {
                    opacity: introHidden ? 0 : 1,
                    transition: introHidden
                      ? "none"
                      : "opacity 500ms cubic-bezier(0.22, 1, 0.36, 1) 260ms",
                  }
            }
          >
            <div className="border-[#E8B86D]/35 flex h-[54px] w-[30px] items-start justify-center rounded-3xl border-[3px] p-1.5 backdrop-blur-sm hover:border-[#FF7A1A]">
              <motion.div
                animate={
                  classicView
                    ? { y: 0 }
                    : {
                        y: [0, 20, 0],
                      }
                }
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  repeatType: "loop",
                }}
                className="bg-[#E8B86D] mb-1 h-2.5 w-2.5 rounded-full"
              />
            </div>
          </button>
        </motion.div>
      </motion.div>
    </section>
  );
};

export default Hero;
