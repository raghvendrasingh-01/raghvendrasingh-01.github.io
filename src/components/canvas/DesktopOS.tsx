import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { ARENA_CONFIG, liveApps, projects, technologies } from "../../constants";
import { CGPA, config } from "../../constants/config";
import type { ScrollMetrics } from "../../context/ExperienceContext";
import desktopWallpaper from "../../assets/desktop-wallpaper.webp";
import type { TLiveAppLink } from "../../types";
import {
  playClickChime,
  playCommandBeep,
  playHoverTick,
  startAmbientSynth,
  stopAmbientSynth,
} from "../../utils/sound";
import { showToast } from "../../utils/toast";
import Dock, { type DockItemData } from "../layout/Dock";
import { DesktopIcon, type DesktopIconId } from "./DesktopIcons";

type WindowId =
  | "pulse"
  | "resume"
  | "speed"
  | "study"
  | "tax"
  | "about"
  | "terminal"
  | "apps";

interface TerminalEntry {
  id: number;
  type: "cmd" | "out" | "accent";
  text: string;
}

export interface DesktopOSProps {
  onNavigate: (route: string) => void;
  onJumpStage: (stageId: string) => void;
  screenFocused: boolean;
  terminalRequestId?: number;
  onFocusScreen: (focused: boolean) => void;
  onToggleFocus: () => void;
  scrollRef?: MutableRefObject<ScrollMetrics>;
  spatialActive?: boolean;
}

const APP_PROJECT_MAP: Record<string, string> = {
  pulse: "pulse",
  resume: "resume-screener",
  speed: "speed",
  study: "study-planner",
  tax: "tax-calculator",
};

// 2x supersampled native resolution matching 6.32 x 3.48 local screen units at distanceFactor={2}
const OS_WIDTH = 1264;
const OS_HEIGHT = 696;
const WORKSPACE_HEIGHT = 648;
const WIN_W = 840;
const WIN_H = 486;

function formatClock(d: Date): string {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

type NotchTab = "media" | "actions" | "status";

interface AmbientTrack {
  title: string;
  subtitle: string;
  durationSec: number;
  accent: string;
}

const AMBIENT_TRACKS: AmbientTrack[] = [
  {
    title: "Event Horizon Drone",
    subtitle: "Deep Space Pad • Web Audio",
    durationSec: 184,
    accent: "#FF7A1A",
  },
  {
    title: "Solar Drift",
    subtitle: "Warm Harmonic Pad • Web Audio",
    durationSec: 212,
    accent: "#E8B86D",
  },
  {
    title: "Orbital Lo-Fi Pad",
    subtitle: "Midnight Coding Synth • Web Audio",
    durationSec: 168,
    accent: "#38BDF8",
  },
];

const FALLBACK_CP_SOLVED =
  ARENA_CONFIG.leetcode.totalSolved + ARENA_CONFIG.codeforces.totalSolved;

function formatShortDate(d: Date): string {
  return `${WEEKDAYS[d.getDay()]} ${String(d.getDate()).padStart(2, "0")} ${MONTHS[d.getMonth()]}`;
}

function formatTrackTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

interface DesktopItemMeta {
  id: WindowId | "contact";
  label: string;
  accent: string;
}

const LEFT_COL_1: DesktopItemMeta[] = [
  { id: "pulse", label: "Pulse", accent: "#FF7A1A" },
  { id: "resume", label: "Resume AI", accent: "#00cea8" },
  { id: "speed", label: "SpeedType", accent: "#38bdf8" },
  { id: "study", label: "StudyPlan", accent: "#E8B86D" },
];

const LEFT_COL_2: DesktopItemMeta[] = [
  { id: "tax", label: "TaxCalc", accent: "#34d399" },
  { id: "about", label: "OSS & Resume", accent: "#E8B86D" },
  { id: "terminal", label: "Terminal.sh", accent: "#FF7A1A" },
  { id: "contact", label: "Contact.mail", accent: "#38bdf8" },
];

const DOCK_ITEMS: DesktopItemMeta[] = [
  { id: "apps", label: "Finder / Apps", accent: "#E8B86D" },
  { id: "terminal", label: "Terminal.sh", accent: "#FF7A1A" },
  { id: "speed", label: "SpeedType", accent: "#38bdf8" },
  { id: "resume", label: "Resume AI", accent: "#00cea8" },
  { id: "pulse", label: "Pulse", accent: "#FF7A1A" },
  { id: "contact", label: "Contact.mail", accent: "#f472b6" },
];

const ShortcutSvg = ({
  id,
  size = 32,
}: {
  id: WindowId | "contact";
  size?: number | string;
}) => <DesktopIcon id={id} size={size} />;

const DesktopOS = React.memo(
  ({
    onNavigate,
    onJumpStage,
    screenFocused,
    terminalRequestId = 0,
    onFocusScreen,
    onToggleFocus,
    scrollRef,
    spatialActive = true,
  }: DesktopOSProps) => {
    const rootRef = useRef<HTMLDivElement>(null);
    const wallpaperRef = useRef<HTMLDivElement>(null);
    const [clock, setClock] = useState(() => formatClock(new Date()));
    const [shortDate, setShortDate] = useState(() => formatShortDate(new Date()));
    const [notchExpanded, setNotchExpanded] = useState(false);
    const [notchTab, setNotchTab] = useState<NotchTab>("media");
    const [trackIdx, setTrackIdx] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [trackPos, setTrackPos] = useState(0);
    const [cpSolved, setCpSolved] = useState(FALLBACK_CP_SOLVED);
    const [openWindows, setOpenWindows] = useState<WindowId[]>([]);
    const [activeWindow, setActiveWindow] = useState<WindowId | null>(null);
    const [contactUnread, setContactUnread] = useState(true);
    const [windowPos, setWindowPos] = useState<{ x: number; y: number }>({
      x: 388,
      y: 24,
    });
    const dragStateRef = useRef<{
      startX: number;
      startY: number;
      origX: number;
      origY: number;
      scale: number;
    } | null>(null);

    const [input, setInput] = useState("");
    const [cwd, setCwd] = useState("/home/raghav/portfolio");
    const [history, setHistory] = useState<TerminalEntry[]>([
      {
        id: 1,
        type: "accent",
        text: "RAGHAV-OS v2.6 // INTERACTIVE WORKSPACE",
      },
      {
        id: 2,
        type: "out",
        text: "Type 'help', 'whoami', 'neofetch', or 'apps'",
      },
    ]);
    const inputRef = useRef<HTMLInputElement>(null);
    const scrollBoxRef = useRef<HTMLDivElement>(null);
    const nextEntryId = useRef(3);
    const bootTimeRef = useRef<number>(Date.now());
    const cwdRef = useRef("/home/raghav/portfolio");
    const cmdHistoryRef = useRef<string[]>([]);
    const historyCursorRef = useRef(-1);
    const draftInputRef = useRef("");
    const lastTerminalRequestRef = useRef(0);
    const contactFocusTimerRef = useRef<number | null>(null);
    const topBarHideTimerRef = useRef<number | null>(null);

    const showTopBar = useCallback(() => {
      if (topBarHideTimerRef.current !== null) {
        window.clearTimeout(topBarHideTimerRef.current);
        topBarHideTimerRef.current = null;
      }
      setNotchExpanded(true);
    }, []);

    const scheduleHideTopBar = useCallback(() => {
      if (topBarHideTimerRef.current !== null) {
        window.clearTimeout(topBarHideTimerRef.current);
      }
      topBarHideTimerRef.current = window.setTimeout(() => {
        topBarHideTimerRef.current = null;
        setNotchExpanded(false);
      }, 280);
    }, []);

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

    useEffect(() => {
      if (!spatialActive && isPlaying) {
        stopAmbientSynth();
        setIsPlaying(false);
      }
    }, [spatialActive, isPlaying]);

    useEffect(() => {
      return () => {
        stopAmbientSynth();
      };
    }, []);

    useEffect(() => {
      if (!isPlaying) return undefined;
      const timer = window.setInterval(() => {
        setTrackPos((prev) => {
          const dur = AMBIENT_TRACKS[trackIdx].durationSec;
          return prev + 1 >= dur ? 0 : prev + 1;
        });
      }, 1000);
      return () => window.clearInterval(timer);
    }, [isPlaying, trackIdx]);

    const focusTerminalInput = useCallback(() => {
      const inputEl = inputRef.current;
      if (!inputEl) return;
      inputEl.focus({ preventScroll: true });
    }, []);

    const focusContactAfterJump = useCallback(() => {
      if (contactFocusTimerRef.current !== null) {
        window.clearTimeout(contactFocusTimerRef.current);
      }
      let attempts = 0;
      const poll = () => {
        attempts += 1;
        const contactInput = document.querySelector<HTMLInputElement>(
          '#contact input[name="name"]'
        );
        if (contactInput) {
          const rect = contactInput.getBoundingClientRect();
          const inView = rect.top >= 0 && rect.bottom <= window.innerHeight;
          const stageInner = contactInput
            .closest<HTMLElement>('[data-spatial-wrapper="true"]')
            ?.querySelector<HTMLElement>('div[style*="preserve-3d"]');
          const interactive =
            !stageInner || getComputedStyle(stageInner).pointerEvents !== "none";
          if (inView && interactive) {
            contactInput.focus({ preventScroll: true });
            contactFocusTimerRef.current = null;
            return;
          }
        }
        if (attempts < 10) {
          contactFocusTimerRef.current = window.setTimeout(poll, 140);
        } else {
          contactFocusTimerRef.current = null;
        }
      };
      contactFocusTimerRef.current = window.setTimeout(poll, 550);
    }, []);

    useEffect(() => {
      return () => {
        if (contactFocusTimerRef.current !== null) {
          window.clearTimeout(contactFocusTimerRef.current);
        }
        if (topBarHideTimerRef.current !== null) {
          window.clearTimeout(topBarHideTimerRef.current);
        }
      };
    }, []);

    useEffect(() => {
      const id = window.setInterval(() => {
        const now = new Date();
        setClock(formatClock(now));
        setShortDate(formatShortDate(now));
      }, 15000);
      return () => window.clearInterval(id);
    }, []);

    useEffect(() => {
      const el = wallpaperRef.current;
      if (!el) return;
      if (!spatialActive || !scrollRef) {
        el.style.opacity = "1";
        return;
      }

      let rafId = 0;
      let lastOpacity = -1;

      const tick = () => {
        const nextOpacity = Math.max(0, 1 - scrollRef.current.heroProgress / 0.55);
        if (Math.abs(nextOpacity - lastOpacity) > 0.002) {
          lastOpacity = nextOpacity;
          el.style.opacity = nextOpacity.toFixed(3);
        }
        rafId = window.requestAnimationFrame(tick);
      };

      tick();
      return () => {
        window.cancelAnimationFrame(rafId);
      };
    }, [scrollRef, spatialActive]);

    useEffect(() => {
      if (activeWindow === "terminal" && scrollBoxRef.current) {
        scrollBoxRef.current.scrollTop = scrollBoxRef.current.scrollHeight;
      }
    }, [history, activeWindow]);

    useEffect(() => {
      if (terminalRequestId > lastTerminalRequestRef.current) {
        lastTerminalRequestRef.current = terminalRequestId;
        setOpenWindows((prev) =>
          prev.includes("terminal") ? prev : [...prev, "terminal"]
        );
        setActiveWindow("terminal");
      }
    }, [terminalRequestId]);

    useEffect(() => {
      if (!screenFocused) {
        if (document.activeElement === inputRef.current) {
          inputRef.current?.blur();
        }
        return;
      }
      if (activeWindow !== "terminal") return;
      const rafId = window.requestAnimationFrame(focusTerminalInput);
      const t1 = window.setTimeout(focusTerminalInput, 80);
      const t2 = window.setTimeout(focusTerminalInput, 260);
      const t3 = window.setTimeout(focusTerminalInput, 520);
      const t4 = window.setTimeout(focusTerminalInput, 780);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(t1);
        window.clearTimeout(t2);
        window.clearTimeout(t3);
        window.clearTimeout(t4);
      };
    }, [activeWindow, screenFocused, terminalRequestId, focusTerminalInput]);

    const allMetaMap = useMemo(() => {
      const map: Record<string, DesktopItemMeta> = {};
      [...LEFT_COL_1, ...LEFT_COL_2, ...DOCK_ITEMS].forEach((item) => {
        map[item.id] = item;
      });
      return map;
    }, []);

    const openItem = (id: WindowId | "contact") => {
      playClickChime();
      if (id === "contact") {
        onFocusScreen(false);
        onJumpStage("contact");
        focusContactAfterJump();
        return;
      }
      if (!screenFocused) {
        onFocusScreen(true);
      }
      setOpenWindows((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setActiveWindow(id);
      if (id === "terminal") {
        window.requestAnimationFrame(focusTerminalInput);
      }
    };

    const closeWindow = (id: WindowId) => {
      playClickChime();
      setOpenWindows((prev) => {
        const next = prev.filter((w) => w !== id);
        if (activeWindow === id) {
          setActiveWindow(next.length > 0 ? next[next.length - 1] : null);
        }
        return next;
      });
    };

    const minimizeWindow = () => {
      playClickChime();
      setActiveWindow(null);
    };

    const toggleDockItem = (id: WindowId | "contact") => {
      if (id === "contact") {
        openItem("contact");
        return;
      }
      if (activeWindow === id) {
        minimizeWindow();
      } else {
        openItem(id);
      }
    };

    const handleWindowTitlePointerDown = (
      e: React.PointerEvent<HTMLDivElement>
    ) => {
      e.stopPropagation();
      const rect = rootRef.current?.getBoundingClientRect();
      const scale = rect && rect.width > 0 ? rect.width / OS_WIDTH : 1;

      dragStateRef.current = {
        startX: e.clientX,
        startY: e.clientY,
        origX: windowPos.x,
        origY: windowPos.y,
        scale,
      };

      const onMove = (ev: PointerEvent) => {
        if (!dragStateRef.current) return;
        const s = dragStateRef.current.scale || 1;
        const dx = (ev.clientX - dragStateRef.current.startX) / s;
        const dy = (ev.clientY - dragStateRef.current.startY) / s;
        const maxX = OS_WIDTH - WIN_W - 16;
        const maxY = WORKSPACE_HEIGHT - WIN_H - 12;
        setWindowPos({
          x: Math.max(16, Math.min(maxX, dragStateRef.current.origX + dx)),
          y: Math.max(12, Math.min(maxY, dragStateRef.current.origY + dy)),
        });
      };

      const onUp = () => {
        dragStateRef.current = null;
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (activeWindow === "terminal") {
          window.requestAnimationFrame(focusTerminalInput);
        }
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    };

    const appendLines = (
      entries: Array<{ type: TerminalEntry["type"]; text: string }>
    ) => {
      setHistory((prev) => [
        ...prev.slice(-80),
        ...entries.map((entry) => ({
          id: nextEntryId.current++,
          ...entry,
        })),
      ]);
    };

    const virtualDirChildren = useMemo<
      Record<string, { dirs: string[]; files: string[] }>
    >(
      () => ({
        "/": { dirs: ["bin", "etc", "home"], files: [] },
        "/bin": { dirs: [], files: ["sh", "cat", "ls", "ping"] },
        "/etc": { dirs: [], files: ["raghav-os.conf"] },
        "/home": { dirs: ["raghav"], files: [] },
        "/home/raghav": { dirs: ["portfolio"], files: [] },
        "/home/raghav/portfolio": {
          dirs: ["projects"],
          files: ["about.md", "skills.txt", "resume.pdf", "contact.sh"],
        },
        "/home/raghav/portfolio/projects": {
          dirs: liveApps.map((a) => a.command),
          files: [],
        },
        ...Object.fromEntries(
          liveApps.map((a) => [
            `/home/raghav/portfolio/projects/${a.command}`,
            { dirs: [], files: ["README.md"] },
          ])
        ),
      }),
      []
    );

    const resolveVirtualPath = useCallback(
      (current: string, targetArg: string): string | null => {
        const cleanTarget = targetArg.trim();
        if (!cleanTarget || cleanTarget === "~") {
          return "/home/raghav/portfolio";
        }
        const baseParts = cleanTarget.startsWith("/")
          ? []
          : cleanTarget.startsWith("~/")
          ? ["home", "raghav", "portfolio"]
          : current.split("/").filter(Boolean);
        const segments = (
          cleanTarget.startsWith("~/") ? cleanTarget.slice(2) : cleanTarget
        )
          .split("/")
          .filter(Boolean);
        for (const seg of segments) {
          if (seg === ".") continue;
          if (seg === "..") {
            if (baseParts.length > 0) baseParts.pop();
          } else {
            baseParts.push(seg.toLowerCase());
          }
        }
        const resolved = "/" + baseParts.join("/");
        return resolved in virtualDirChildren ? resolved : null;
      },
      [virtualDirChildren]
    );

    const commandSuggestions = useMemo(
      () =>
        Array.from(
          new Set([
            "help",
            "apps",
            "about",
            "tech",
            "projects",
            "arena",
            "contact",
            "clear",
            "cls",
            "whoami",
            "neofetch",
            "skills",
            "cat skills.txt",
            "cat about.md",
            "cat resume.pdf",
            "oss",
            "resume",
            "cv",
            "download cv",
            "socials",
            "links",
            "github",
            "linkedin",
            "email",
            "copy email",
            "pwd",
            "ls",
            "ls -la",
            "cd",
            "date",
            "ping",
            "echo",
            "sudo hire raghav",
            "exit",
            "quit",
            ...liveApps.map((a) => `open ${a.command}`),
          ])
        ),
      []
    );

    const launchAppTarget = useCallback(
      (target: string) => {
        if (/^https?:\/\//i.test(target)) {
          window.open(target, "_blank", "noopener,noreferrer");
          return;
        }
        onNavigate(target);
      },
      [onNavigate]
    );

    const runCommand = (raw: string) => {
      const trimmed = raw.trim();
      const cmd = trimmed.toLowerCase();
      if (!cmd) return;

      cmdHistoryRef.current = [...cmdHistoryRef.current.slice(-49), trimmed];
      historyCursorRef.current = -1;
      draftInputRef.current = "";

      playCommandBeep();

      if (cmd === "clear" || cmd === "cls") {
        setHistory([
          {
            id: nextEntryId.current++,
            type: "accent",
            text: "Console cleared.",
          },
        ]);
        return;
      }

      if (cmd === "exit" || cmd === "quit") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Closing terminal session..." },
        ]);
        closeWindow("terminal");
        onFocusScreen(false);
        return;
      }

      if (cmd === "help") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: "Identity: whoami | neofetch | skills | oss | resume | cv | socials",
          },
          {
            type: "out",
            text: "Files: pwd | ls | ls -la | cd <dir> | cat about.md | cat skills.txt | cat resume.pdf",
          },
          {
            type: "out",
            text: "Nav: apps | open <app> | about | tech | projects | arena | contact",
          },
          {
            type: "out",
            text: "Utils: github | linkedin | copy email | ping | date | echo <text> | sudo hire raghav | clear | exit",
          },
          {
            type: "accent",
            text: "Apps: pulse, resume, speed, study, tax (Tab = autocomplete, ↑/↓ = history, Ctrl+L = clear)",
          },
        ]);
        return;
      }

      if (cmd === "whoami") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: "Raghvendra Singh — Full-Stack & AI Engineer",
          },
          { type: "out", text: "Institution: IIIT Bhubaneswar" },
          {
            type: "out",
            text: "Focus: 3D WebGL, React/TypeScript, FastAPI, AI Agents",
          },
          {
            type: "out",
            text: "Status: Open to Internships & Full-Stack/AI Roles",
          },
        ]);
        return;
      }

      if (cmd === "neofetch") {
        const uptimeSec = Math.max(
          0,
          Math.floor((Date.now() - bootTimeRef.current) / 1000)
        );
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "OS: RAGHAV-OS v2.6" },
          { type: "out", text: "USER: raghav@singularity" },
          { type: "out", text: "INSTITUTION: IIIT Bhubaneswar" },
          {
            type: "out",
            text: "STACK: React • TS • Three.js • FastAPI • Python",
          },
          { type: "out", text: "SHIPPED: 5 Live Interactive Apps" },
          {
            type: "out",
            text: "THEME: Solar Editorial // Obsidian + Amber",
          },
          { type: "accent", text: `UPTIME: ${uptimeSec}s` },
        ]);
        return;
      }

      if (cmd === "skills" || cmd === "cat skills.txt") {
        const categories = [
          "Frontend",
          "3D & Motion",
          "Backend & Data",
          "Tooling",
        ] as const;
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          ...categories.map((cat) => ({
            type: "out" as const,
            text: `${cat}: ${technologies
              .filter((t) => t.category === cat)
              .map((t) => t.name)
              .join(", ")}`,
          })),
        ]);
        return;
      }

      if (cmd === "oss" || cmd === "resume") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: "Opening OSS & Resume window...",
          },
        ]);
        openItem("about");
        return;
      }

      if (cmd === "cv" || cmd === "download cv" || cmd === "cat resume.pdf") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Opening Resume PDF..." },
        ]);
        playClickChime();
        window.open(config.html.resumeUrl, "_blank", "noopener,noreferrer");
        return;
      }

      if (cmd === "socials" || cmd === "links") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "GitHub: github.com/raghvendrasingh-01" },
          {
            type: "out",
            text: "LinkedIn: linkedin.com/in/raghvendra-singh-480ab536b",
          },
          { type: "out", text: `Email: ${config.html.email}` },
        ]);
        return;
      }

      if (cmd === "github") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Opening GitHub profile..." },
        ]);
        playClickChime();
        window.open(
          "https://github.com/raghvendrasingh-01",
          "_blank",
          "noopener,noreferrer"
        );
        return;
      }

      if (cmd === "linkedin") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Opening LinkedIn profile..." },
        ]);
        playClickChime();
        window.open(
          "https://www.linkedin.com/in/raghvendra-singh-480ab536b",
          "_blank",
          "noopener,noreferrer"
        );
        return;
      }

      if (cmd === "email" || cmd === "copy email") {
        void navigator.clipboard?.writeText(config.html.email);
        showToast("Email copied to clipboard", "success");
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: `Copied ${config.html.email} to clipboard.`,
          },
        ]);
        playClickChime();
        return;
      }

      if (cmd === "pwd") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "out", text: cwdRef.current },
        ]);
        return;
      }

      if (cmd === "cd" || cmd.startsWith("cd ")) {
        const targetArg = trimmed.slice(2).trim();
        const resolved = resolveVirtualPath(cwdRef.current, targetArg);
        if (resolved) {
          cwdRef.current = resolved;
          setCwd(resolved);
          appendLines([
            { type: "cmd", text: `> ${trimmed}` },
            { type: "out", text: resolved },
          ]);
        } else {
          const curEntry = virtualDirChildren[cwdRef.current];
          const isKnownFile = Boolean(
            curEntry?.files.includes(targetArg.toLowerCase())
          );
          const msg = isKnownFile
            ? `cd: ${targetArg}: Not a directory`
            : `cd: ${targetArg}: No such file or directory`;
          appendLines([
            { type: "cmd", text: `> ${trimmed}` },
            { type: "out", text: msg },
          ]);
        }
        return;
      }

      if (cmd === "ls" || cmd === "ls -la") {
        const cur = cwdRef.current;
        const node = virtualDirChildren[cur];
        const listingParts = [
          ...(node?.dirs.map((d) => `${d}/`) ?? []),
          ...(node?.files ?? []),
        ];
        const dirListing =
          listingParts.length > 0 ? listingParts.join("  ") : "(empty)";
        const entries: Array<{ type: TerminalEntry["type"]; text: string }> = [
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: dirListing },
        ];
        if (
          cur === "/home/raghav/portfolio" ||
          cur === "/home/raghav/portfolio/projects"
        ) {
          entries.push({
            type: "out",
            text: `apps: ${liveApps.map((a) => `${a.command} (${a.route})`).join(" • ")}`,
          });
        }
        appendLines(entries);
        return;
      }

      if (cmd === "cat about.md") {
        const aboutLines = config.sections.about.content
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean);
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          ...aboutLines.map((text) => ({ type: "out" as const, text })),
        ]);
        return;
      }

      if (cmd === "date") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "out", text: new Date().toLocaleString() },
        ]);
        return;
      }

      if (cmd === "ping") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "PONG // 0.4ms — Singularity Core online" },
        ]);
        return;
      }

      if (cmd === "echo" || cmd.startsWith("echo ")) {
        const echoed = trimmed.slice(4).trim();
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "out", text: echoed },
        ]);
        return;
      }

      if (cmd === "sudo" || cmd.startsWith("sudo ")) {
        void navigator.clipboard?.writeText(config.html.email);
        showToast("Email copied to clipboard", "success");
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: "[sudo] privilege granted — opening priority contact channel...",
          },
          {
            type: "out",
            text: `Copied ${config.html.email} to clipboard.`,
          },
        ]);
        playClickChime();
        onFocusScreen(false);
        onJumpStage("contact");
        focusContactAfterJump();
        return;
      }

      if (cmd === "apps") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: liveApps.map((a) => `${a.command} (${a.route})`).join(" • "),
          },
        ]);
        return;
      }

      if (cmd === "about" || cmd === "overview") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Warping to Stage 01 // Overview..." },
        ]);
        onFocusScreen(false);
        onJumpStage("about");
        return;
      }

      if (cmd === "tech" || cmd === "stack") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          {
            type: "accent",
            text: "Warping to Stage 02 // Tech Constellation...",
          },
        ]);
        onFocusScreen(false);
        onJumpStage("tech");
        return;
      }

      if (cmd === "projects" || cmd === "arcade") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Warping to Stage 03 // Live App Arcade..." },
        ]);
        onFocusScreen(false);
        onJumpStage("projects");
        return;
      }

      if (cmd === "arena" || cmd === "cp" || cmd === "stats") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Warping to Stage 04 // Coding Arena..." },
        ]);
        onFocusScreen(false);
        onJumpStage("arena");
        return;
      }

      if (cmd === "contact" || cmd === "earth") {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: "Warping to Stage 05 // Orbital Beacon..." },
        ]);
        onFocusScreen(false);
        onJumpStage("contact");
        focusContactAfterJump();
        return;
      }

      const appToken = cmd.startsWith("open ") ? cmd.slice(5).trim() : cmd;
      const matchedApp = liveApps.find(
        (a) =>
          a.command === appToken ||
          a.id === appToken ||
          a.route === `/${appToken}` ||
          a.title.toLowerCase().includes(appToken)
      );

      if (matchedApp) {
        appendLines([
          { type: "cmd", text: `> ${trimmed}` },
          { type: "accent", text: `Launching ${matchedApp.title}...` },
        ]);
        playClickChime();
        launchAppTarget(matchedApp.liveUrl);
        return;
      }

      appendLines([
        { type: "cmd", text: `> ${trimmed}` },
        {
          type: "out",
          text: `Unknown command '${cmd}'. Try 'help' or 'apps'.`,
        },
      ]);
    };

    const handleTerminalKeyDown = (
      e: React.KeyboardEvent<HTMLInputElement>
    ) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
        e.preventDefault();
        runCommand("clear");
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        const cmds = cmdHistoryRef.current;
        if (cmds.length === 0) return;
        if (historyCursorRef.current === -1) {
          draftInputRef.current = input;
          historyCursorRef.current = cmds.length - 1;
        } else {
          historyCursorRef.current = Math.max(0, historyCursorRef.current - 1);
        }
        setInput(cmds[historyCursorRef.current]);
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        const cmds = cmdHistoryRef.current;
        if (historyCursorRef.current === -1) return;
        if (historyCursorRef.current < cmds.length - 1) {
          historyCursorRef.current += 1;
          setInput(cmds[historyCursorRef.current]);
        } else {
          historyCursorRef.current = -1;
          setInput(draftInputRef.current);
        }
        return;
      }

      if (e.key === "Tab") {
        e.preventDefault();
        const trimmedStart = input.trimStart();
        const typed = trimmedStart.toLowerCase();
        if (!typed) {
          appendLines([
            { type: "cmd", text: ">" },
            {
              type: "out",
              text: "whoami  neofetch  skills  cv  socials  apps  open <app>  cd <dir>  help",
            },
          ]);
          playCommandBeep();
          return;
        }
        if (typed.startsWith("cd ")) {
          const rawArg = trimmedStart.slice(3);
          const lastSlash = rawArg.lastIndexOf("/");
          const dirPrefix = lastSlash >= 0 ? rawArg.slice(0, lastSlash + 1) : "";
          const partial = (
            lastSlash >= 0 ? rawArg.slice(lastSlash + 1) : rawArg
          ).toLowerCase();
          const targetBase = dirPrefix
            ? resolveVirtualPath(cwdRef.current, dirPrefix)
            : cwdRef.current;
          if (!targetBase) return;
          const dirs = virtualDirChildren[targetBase]?.dirs ?? [];
          const dirMatches = dirs.filter((d) => d.startsWith(partial));
          if (dirMatches.length === 1) {
            setInput(`cd ${dirPrefix}${dirMatches[0]}`);
            playHoverTick();
          } else if (dirMatches.length > 1) {
            let prefix = dirMatches[0];
            for (let i = 1; i < dirMatches.length; i++) {
              while (!dirMatches[i].startsWith(prefix) && prefix.length > 0) {
                prefix = prefix.slice(0, -1);
              }
            }
            if (prefix.length > partial.length) {
              setInput(`cd ${dirPrefix}${prefix}`);
            }
            appendLines([
              { type: "cmd", text: `> ${input}` },
              {
                type: "out",
                text: dirMatches.map((d) => `${d}/`).join("  "),
              },
            ]);
            playCommandBeep();
          }
          return;
        }
        const matches = commandSuggestions.filter((c) => c.startsWith(typed));
        if (matches.length === 1) {
          const completed =
            matches[0] === "echo" || matches[0] === "cd"
              ? `${matches[0]} `
              : matches[0];
          setInput(completed);
          playHoverTick();
        } else if (matches.length > 1) {
          let prefix = matches[0];
          for (let i = 1; i < matches.length; i++) {
            while (!matches[i].startsWith(prefix) && prefix.length > 0) {
              prefix = prefix.slice(0, -1);
            }
          }
          if (prefix.length > typed.length) {
            setInput(prefix);
          }
          appendLines([
            { type: "cmd", text: `> ${input}` },
            { type: "out", text: matches.join("  ") },
          ]);
          playCommandBeep();
        }
      }
    };

    const activeApp: TLiveAppLink | undefined = activeWindow
      ? liveApps.find((a) => a.id === activeWindow)
      : undefined;
    const activeProject = activeApp
      ? projects.find((p) => p.id === APP_PROJECT_MAP[activeApp.id])
      : undefined;

    const activeWindowMeta = activeWindow
      ? allMetaMap[activeWindow]
      : undefined;

    const dockIconNode = (id: DesktopIconId) => (
      <span className="flex h-full w-full items-center justify-center drop-shadow-[0_6px_10px_rgba(0,0,0,0.55)]">
        <DesktopIcon id={id} size="100%" />
      </span>
    );

    const dockItems: DockItemData[] = [
      {
        icon: dockIconNode("apps"),
        label: "Finder / Apps",
        active: openWindows.includes("apps"),
        onClick: () => toggleDockItem("apps"),
        menu: [
          {
            label: activeWindow === "apps" ? "Minimize Apps" : "Open Apps Drawer",
            onClick: () => toggleDockItem("apps"),
          },
          { separator: true },
          {
            label: "Quick Launch",
            items: liveApps.map((app) => ({
              label: app.title,
              shortcut: app.badge,
              onClick: () => {
                playClickChime();
                launchAppTarget(app.liveUrl);
              },
            })),
          },
          { separator: true },
          {
            label: "Zoom Desk View",
            checked: screenFocused,
            shortcut: "F",
            onClick: () => {
              playClickChime();
              onToggleFocus();
            },
          },
        ],
      },
      {
        icon: dockIconNode("dock-terminal"),
        label: "Terminal.sh",
        active: openWindows.includes("terminal"),
        onClick: () => toggleDockItem("terminal"),
        menu: [
          {
            label:
              activeWindow === "terminal"
                ? "Minimize Terminal"
                : "Open Terminal",
            shortcut: "`",
            onClick: () => toggleDockItem("terminal"),
          },
          {
            label: "List Apps",
            onClick: () => {
              openItem("terminal");
              runCommand("apps");
            },
          },
          {
            label: "Clear Console",
            onClick: () => {
              openItem("terminal");
              runCommand("clear");
            },
          },
          { separator: true },
          {
            label: "Close Window",
            disabled: !openWindows.includes("terminal"),
            onClick: () => closeWindow("terminal"),
          },
        ],
      },
      {
        icon: dockIconNode("dock-editor"),
        label: "Resume AI",
        active: openWindows.includes("resume"),
        onClick: () => toggleDockItem("resume"),
        menu: [
          {
            label:
              activeWindow === "resume"
                ? "Minimize Preview"
                : "Preview Window",
            onClick: () => toggleDockItem("resume"),
          },
          {
            label: "Launch Fullscreen",
            onClick: () => {
              const app = liveApps.find((a) => a.id === "resume");
              if (app) {
                playClickChime();
                launchAppTarget(app.liveUrl);
              }
            },
          },
          { separator: true },
          {
            label: "Close Window",
            disabled: !openWindows.includes("resume"),
            onClick: () => closeWindow("resume"),
          },
        ],
      },
      {
        icon: dockIconNode("dock-globe"),
        label: "Live Arcade",
        active: openWindows.includes("pulse"),
        onClick: () => {
          playClickChime();
          onFocusScreen(false);
          onJumpStage("projects");
        },
        menu: [
          {
            label: "Jump to Live Arcade",
            shortcut: "3",
            onClick: () => {
              playClickChime();
              onFocusScreen(false);
              onJumpStage("projects");
            },
          },
          {
            label: "Open Pulse Preview",
            onClick: () => openItem("pulse"),
          },
          {
            label: "Open SpeedType",
            onClick: () => openItem("speed"),
          },
        ],
      },
      {
        icon: dockIconNode("contact"),
        label: "Contact.mail",
        badge: contactUnread ? 1 : false,
        onClick: () => {
          setContactUnread(false);
          toggleDockItem("contact");
        },
        menu: [
          {
            label: "Open Contact Beacon",
            shortcut: "5",
            onClick: () => {
              setContactUnread(false);
              openItem("contact");
            },
          },
          {
            label: "Copy Email",
            onClick: () => {
              playClickChime();
              void navigator.clipboard?.writeText(config.html.email);
              showToast("Email copied to clipboard", "success");
            },
          },
        ],
      },
      {
        icon: dockIconNode("dock-settings"),
        label: "OSS & Resume",
        active: openWindows.includes("about"),
        onClick: () => toggleDockItem("about"),
        menu: [
          {
            label:
              activeWindow === "about"
                ? "Minimize OSS & Resume"
                : "Open OSS & Resume",
            onClick: () => toggleDockItem("about"),
          },
          {
            label: "Download Resume PDF",
            onClick: () => {
              playClickChime();
              window.open(config.html.resumeUrl, "_blank", "noopener,noreferrer");
            },
          },
          { separator: true },
          {
            label: screenFocused ? "Exit Zoom View" : "Focus 3D Monitor",
            checked: screenFocused,
            shortcut: "F",
            onClick: () => {
              playClickChime();
              onToggleFocus();
            },
          },
        ],
      },
    ];

    return (
      <div
        ref={rootRef}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          width: OS_WIDTH,
          height: OS_HEIGHT,
          backgroundColor: "#09090B",
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        }}
        className="relative flex select-none flex-col overflow-hidden rounded-none text-[#F5F0E6]"
      >
        <div
          ref={wallpaperRef}
          aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(rgba(9, 9, 11, 0.24), rgba(9, 9, 11, 0.34)), url(${desktopWallpaper})`,
            backgroundSize: "cover",
            backgroundPosition: "center 0%",
            backgroundRepeat: "no-repeat",
          }}
          className="pointer-events-none absolute inset-0"
        />

        <div
          data-testid="desktop-notch"
          onMouseEnter={showTopBar}
          onMouseLeave={scheduleHideTopBar}
          style={{
            width: notchExpanded ? 464 : isPlaying ? 136 : 108,
            height: notchExpanded ? 168 : 34,
            backgroundColor: notchExpanded
              ? "rgba(22, 15, 13, 0.84)"
              : "rgba(20, 14, 12, 0.72)",
            backdropFilter: "blur(24px) saturate(1.6)",
            WebkitBackdropFilter: "blur(24px) saturate(1.6)",
            boxShadow: notchExpanded
              ? "0 18px 42px rgba(0, 0, 0, 0.65), inset 0 -1px 0 rgba(255, 224, 190, 0.16), inset 1px 0 0 rgba(255, 224, 190, 0.1), inset -1px 0 0 rgba(255, 224, 190, 0.1)"
              : "0 8px 20px rgba(0, 0, 0, 0.52), inset 0 -1px 0 rgba(255, 224, 190, 0.16), inset 1px 0 0 rgba(255, 224, 190, 0.08), inset -1px 0 0 rgba(255, 224, 190, 0.08)",
            transition:
              "width 320ms cubic-bezier(0.22, 1, 0.36, 1), height 320ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 320ms cubic-bezier(0.22, 1, 0.36, 1), background-color 220ms ease, box-shadow 220ms ease",
          }}
          className={`absolute left-1/2 top-0 z-30 -translate-x-1/2 text-[#F5F0E6] ${
            notchExpanded ? "rounded-b-[24px]" : "rounded-b-[16px]"
          }`}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden="true"
            className="pointer-events-none absolute -left-[13px] top-0"
          >
            <path
              d="M0 0H14V14C14 6.268 7.732 0 0 0Z"
              fill={
                notchExpanded
                  ? "rgba(22, 15, 13, 0.84)"
                  : "rgba(20, 14, 12, 0.72)"
              }
            />
          </svg>
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            aria-hidden="true"
            className="pointer-events-none absolute -right-[13px] top-0"
          >
            <path
              d="M0 0H14C6.268 0 0 6.268 0 14V0Z"
              fill={
                notchExpanded
                  ? "rgba(22, 15, 13, 0.84)"
                  : "rgba(20, 14, 12, 0.72)"
              }
            />
          </svg>

          <div
            className={`absolute inset-0 flex items-center justify-center gap-2 transition-opacity duration-150 ${
              notchExpanded
                ? "pointer-events-none opacity-0"
                : "opacity-100 delay-100"
            }`}
          >
            <span className="font-mono text-[15px] font-semibold tracking-wider tabular-nums text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
              {clock}
            </span>
            {isPlaying && (
              <span
                aria-label="Ambient audio playing"
                className="flex h-3.5 items-end gap-[2.5px]"
              >
                {[
                  { delay: "0ms", duration: "0.78s", color: "#FF7A1A" },
                  { delay: "160ms", duration: "0.94s", color: "#E8B86D" },
                  { delay: "320ms", duration: "0.72s", color: "#FF7A1A" },
                  { delay: "110ms", duration: "0.86s", color: "#E8B86D" },
                ].map((bar, i) => (
                  <span
                    key={i}
                    className={spatialActive ? "notch-eq-bar w-[2.5px] h-full rounded-full" : "w-[2.5px] h-[60%] rounded-full"}
                    style={{
                      backgroundColor: bar.color,
                      animationDelay: bar.delay,
                      animationDuration: bar.duration,
                    }}
                  />
                ))}
              </span>
            )}
          </div>

          <div
            className={`flex h-full w-full flex-col justify-between overflow-hidden px-4 pb-3.5 pt-2.5 transition-opacity duration-200 ${
              notchExpanded
                ? "opacity-100 delay-75"
                : "pointer-events-none opacity-0"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1 rounded-full bg-white/[0.06] p-0.5">
                {(
                  [
                    { id: "media", label: "Media" },
                    { id: "actions", label: "Quick" },
                    { id: "status", label: "Status" },
                  ] as const
                ).map((tab) => {
                  const active = notchTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onMouseEnter={() => playHoverTick()}
                      onClick={(e) => {
                        e.stopPropagation();
                        playClickChime();
                        setNotchTab(tab.id);
                      }}
                      className={`rounded-full px-3 py-1 font-mono text-[12px] font-semibold transition-colors ${
                        active
                          ? "bg-white/18 text-white"
                          : "text-[#CFC6BA] hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 whitespace-nowrap font-mono text-[13px] tabular-nums">
                <span className="text-[#CFC6BA]">{shortDate}</span>
                <span className="font-semibold text-white">{clock}</span>
              </div>
            </div>

            {notchTab === "media" && (() => {
              const track = AMBIENT_TRACKS[trackIdx];
              const pct = Math.min(100, Math.round((trackPos / track.durationSec) * 100));
              return (
                <div className="flex items-center gap-3.5">
                  <div
                    style={{
                      backgroundImage: `linear-gradient(145deg, ${track.accent}aa, rgba(16, 12, 10, 0.85)), url(${desktopWallpaper})`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                    className="flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-2xl border border-white/15 shadow-lg"
                  >
                    <svg
                      width={26}
                      height={26}
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 18V5l12-2v13" />
                      <circle cx="6" cy="18" r="3" />
                      <circle cx="18" cy="16" r="3" />
                    </svg>
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[16px] font-bold leading-tight text-white">
                        {track.title}
                      </div>
                      <div className="truncate font-mono text-[12px] text-[#CFC6BA]">
                        {track.subtitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-[11px] tabular-nums text-[#B8B0A4]">
                      <span>{formatTrackTime(trackPos)}</span>
                      <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: track.accent,
                          }}
                        />
                      </div>
                      <span>{formatTrackTime(track.durationSec)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous track"
                        onClick={(e) => {
                          e.stopPropagation();
                          playClickChime();
                          const nextIdx =
                            (trackIdx - 1 + AMBIENT_TRACKS.length) %
                            AMBIENT_TRACKS.length;
                          setTrackIdx(nextIdx);
                          setTrackPos(0);
                          if (isPlaying) {
                            startAmbientSynth(nextIdx);
                          }
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                      >
                        <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        aria-label={isPlaying ? "Pause track" : "Play track"}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isPlaying) {
                            stopAmbientSynth();
                            setIsPlaying(false);
                          } else {
                            const started = startAmbientSynth(trackIdx);
                            setIsPlaying(started);
                          }
                        }}
                        className="flex h-7 w-9 items-center justify-center rounded-full bg-white text-[#121110] transition hover:bg-[#FDE68A]"
                      >
                        {isPlaying ? (
                          <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                          </svg>
                        ) : (
                          <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M8 5v14l11-7z" />
                          </svg>
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label="Next track"
                        onClick={(e) => {
                          e.stopPropagation();
                          playClickChime();
                          const nextIdx =
                            (trackIdx + 1) % AMBIENT_TRACKS.length;
                          setTrackIdx(nextIdx);
                          setTrackPos(0);
                          if (isPlaying) {
                            startAmbientSynth(nextIdx);
                          }
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                      >
                        <svg width={13} height={13} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {notchTab === "actions" && (
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openItem("terminal");
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.06] py-4 font-mono text-[12px] font-semibold text-white transition hover:border-[#FF7A1A]/60 hover:bg-white/12"
                >
                  <span className="text-[16px] text-[#FF7A1A]">&gt;_</span>
                  <span>Terminal</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openItem("about");
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.06] py-4 font-mono text-[12px] font-semibold text-white transition hover:border-[#38BDF8]/60 hover:bg-white/12"
                >
                  <span className="text-[16px] text-[#38BDF8]">CV</span>
                  <span>OSS &amp; Resume</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickChime();
                    onToggleFocus();
                  }}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-white/12 bg-white/[0.06] py-4 font-mono text-[12px] font-semibold text-white transition hover:border-[#E8B86D]/60 hover:bg-white/12"
                >
                  <span className="text-[16px] text-[#E8B86D]">◎</span>
                  <span>{screenFocused ? "Exit Zoom" : "Focus"}</span>
                </button>
              </div>
            )}

            {notchTab === "status" && (
              <div className="grid grid-cols-3 gap-2.5 pt-1">
                <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-3 py-3 text-center">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#CFC6BA]">
                    Active
                  </div>
                  <div className="mt-1 truncate text-[14px] font-bold text-white">
                    {activeWindowMeta ? activeWindowMeta.label : "Desktop"}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-3 py-3 text-center">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#CFC6BA]">
                    Live Apps
                  </div>
                  <div className="mt-1 text-[14px] font-bold text-[#00CEA8]">
                    {liveApps.length} Online
                  </div>
                </div>
                <div className="rounded-2xl border border-white/12 bg-white/[0.06] px-3 py-3 text-center">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#CFC6BA]">
                    View
                  </div>
                  <div className="mt-1 text-[14px] font-bold text-[#E8B86D]">
                    {screenFocused ? "Zoomed" : "3D Desk"}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="relative z-10 h-full flex-1 overflow-hidden">
          {activeWindow && (
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: WIN_W,
                height: WIN_H,
                transform: `translate3d(${windowPos.x}px, ${windowPos.y}px, 0)`,
              }}
              className="absolute left-0 top-0 z-20 flex flex-col overflow-hidden rounded-xl border-2 border-[#E8B86D]/25 bg-[#121110] shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            >
              {/* Draggable Window Title Bar */}
              <div
                onPointerDown={handleWindowTitlePointerDown}
                className="flex h-14 shrink-0 cursor-grab items-center justify-between border-b-2 border-[#E8B86D]/20 bg-[#141210] px-5 active:cursor-grabbing"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: activeWindowMeta?.accent || "#FF7A1A",
                    }}
                  />
                  <span className="truncate font-mono text-[20px] font-bold text-[#F5F0E6]">
                    {activeApp ? activeApp.title : activeWindowMeta?.label}
                  </span>
                </div>

                <div
                  onPointerDown={(e) => e.stopPropagation()}
                  className="flex items-center gap-3"
                >
                  {activeApp && (
                    <button
                      type="button"
                      onClick={() => {
                        playClickChime();
                        launchAppTarget(activeApp.liveUrl);
                      }}
                      className="rounded-md border border-[#E8B86D]/40 bg-[#1A1816] px-3 py-1 font-mono text-[17px] font-semibold text-[#E8B86D] transition hover:border-[#FF7A1A] hover:bg-[#FF7A1A] hover:text-[#09090B]"
                    >
                      Open Fullscreen
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Minimize window"
                    onClick={minimizeWindow}
                    className="flex h-8 w-10 items-center justify-center rounded-md border border-[#E8B86D]/20 bg-[#1A1816] font-mono text-[20px] text-[#F5F0E6] hover:border-[#FF7A1A]"
                  >
                    _
                  </button>
                  <button
                    type="button"
                    aria-label="Close window"
                    onClick={() => closeWindow(activeWindow)}
                    className="flex h-8 w-10 items-center justify-center rounded-md border border-rose-400/40 bg-[#401525] font-mono text-[20px] text-rose-200 hover:bg-[#611f37]"
                  >
                    ×
                  </button>
                </div>
              </div>

              {/* Window Body */}
              {activeApp && activeProject ? (
                <div className="flex flex-1 flex-col justify-between bg-[#121110] p-6">
                  <div>
                    <div className="flex items-center justify-between gap-4">
                      <span
                        className="shrink-0 rounded-full px-4 py-1 font-mono text-[17px] font-bold uppercase"
                        style={{
                          backgroundColor: `${activeApp.accent}25`,
                          color: activeApp.accent,
                        }}
                      >
                        {activeProject.category} • {activeApp.badge}
                      </span>
                      <span className="min-w-0 truncate font-mono text-[18px] text-[#A8A29E]">
                        {activeApp.liveUrl.replace(/^https?:\/\//i, "")}
                      </span>
                    </div>

                    <p className="mt-4 line-clamp-3 text-[22px] leading-relaxed text-[#D6CFC2]">
                      {activeProject.description}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-3">
                      {activeProject.tags.map((tag) => (
                        <span
                          key={tag.name}
                          className="rounded-md border border-[#E8B86D]/20 bg-[#141210] px-4 py-1 font-mono text-[18px] text-[#E8B86D]"
                        >
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t-2 border-[#E8B86D]/20 pt-4">
                    <span className="font-mono text-[18px] text-[#A8A29E]">
                      External live project link
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playClickChime();
                        launchAppTarget(activeApp.liveUrl);
                      }}
                      className="rounded-xl bg-[#FF7A1A] px-7 py-2 text-[22px] font-bold text-[#09090B] transition hover:bg-[#ff8f3d]"
                    >
                      Launch App →
                    </button>
                  </div>
                </div>
              ) : activeWindow === "apps" ? (
                <div className="flex flex-1 flex-col justify-between bg-[#121110] p-6">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[19px] font-bold uppercase tracking-wider text-[#E8B86D]">
                      Installed Live Apps (5)
                    </span>
                    <span className="font-mono text-[18px] text-[#A8A29E]">
                      Click to preview or launch
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {liveApps.map((app) => (
                      <button
                        key={app.id}
                        type="button"
                        onMouseEnter={() => playHoverTick()}
                        onClick={() => openItem(app.id as WindowId)}
                        className="flex items-center gap-4 rounded-xl border border-[#E8B86D]/20 bg-[#141210] px-5 py-4 text-left transition hover:border-[#FF7A1A]"
                      >
                        <div
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-[#F5F0E6]"
                          style={{
                            background: `linear-gradient(135deg, ${app.accent}50, #1A1816)`,
                          }}
                        >
                          <ShortcutSvg id={app.id as WindowId} size={28} />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-[21px] font-semibold text-[#F5F0E6]">
                            {app.title}
                          </div>
                          <div className="truncate font-mono text-[17px] text-[#A8A29E]">
                            {app.route} • {app.badge}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : activeWindow === "about" ? (
                <div className="flex flex-1 flex-col justify-between bg-[#121110] p-6">
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-mono text-[22px] font-bold text-[#F5F0E6]">
                          {config.hero.name}
                        </div>
                        <div className="mt-0.5 font-mono text-[16px] text-[#B8B0A4]">
                          B.Tech CSE @ IIIT Bhubaneswar · Full-Stack &amp; AI
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-lg border border-[#E8B86D]/30 bg-[#1A1816] px-3 py-1 font-mono text-[16px] font-bold text-[#E8B86D]">
                          {CGPA} CGPA
                        </span>
                        <span className="rounded-lg border border-[#FF7A1A]/40 bg-[#FF7A1A]/15 px-3 py-1 font-mono text-[16px] font-bold text-[#FF7A1A]">
                          {cpSolved}+ CP
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="font-mono text-[13px] font-bold uppercase tracking-[0.18em] text-[#E8B86D]">
                        Verified Open Source Log
                      </div>
                      <div className="mt-2.5 space-y-2.5">
                        <a
                          href="https://github.com/learning-unlimited/ESP-Website/pulls/raghvendrasingh-01"
                          target="_blank"
                          rel="noopener noreferrer"
                          onMouseEnter={() => playHoverTick()}
                          onClick={() => playClickChime()}
                          className="flex items-center justify-between gap-4 rounded-xl border border-[#E8B86D]/20 bg-[#141210] px-4 py-3 transition hover:border-[#FF7A1A]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#00CEA8]" />
                              <span className="truncate text-[18px] font-bold text-[#F5F0E6]">
                                Learning Unlimited — ESP-Website
                              </span>
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[14px] text-[#B8B0A4]">
                              4 merged PRs (#6113, #6358, #6375, #6395) · Django/Python &amp; UTF-8
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md border border-[#E8B86D]/25 bg-[#0E0D0C] px-3 py-1 font-mono text-[14px] font-semibold text-[#E8B86D]">
                            PRs ↗
                          </span>
                        </a>

                        <a
                          href="https://github.com/oppia/oppia/issues/21869"
                          target="_blank"
                          rel="noopener noreferrer"
                          onMouseEnter={() => playHoverTick()}
                          onClick={() => playClickChime()}
                          className="flex items-center justify-between gap-4 rounded-xl border border-[#E8B86D]/20 bg-[#141210] px-4 py-3 transition hover:border-[#FF7A1A]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#00CEA8]" />
                              <span className="truncate text-[18px] font-bold text-[#F5F0E6]">
                                Oppia Foundation — oppia/oppia
                              </span>
                            </div>
                            <div className="mt-0.5 truncate font-mono text-[14px] text-[#B8B0A4]">
                              Issue #21869 · Backend validation &amp; EdTech contributions
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md border border-[#E8B86D]/25 bg-[#0E0D0C] px-3 py-1 font-mono text-[14px] font-semibold text-[#E8B86D]">
                            Issue ↗
                          </span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t-2 border-[#E8B86D]/20 pt-4">
                    <button
                      type="button"
                      onMouseEnter={() => playHoverTick()}
                      onClick={() => openItem("terminal")}
                      className="rounded-lg border border-[#E8B86D]/25 bg-[#1A1816] px-4 py-2 font-mono text-[16px] font-semibold text-[#F5F0E6] transition hover:border-[#FF7A1A]"
                    >
                      Terminal.sh
                    </button>
                    <a
                      href={config.html.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onMouseEnter={() => playHoverTick()}
                      onClick={() => playClickChime()}
                      className="rounded-lg bg-[#FF7A1A] px-5 py-2 font-mono text-[16px] font-bold text-[#09090B] shadow-[0_0_20px_rgba(255,122,26,0.3)] transition hover:bg-[#ff8f3d]"
                    >
                      View / Download Resume (PDF) ↗
                    </a>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => inputRef.current?.focus()}
                  className="flex min-h-0 flex-1 flex-col justify-between bg-[#0E0D0C] p-5"
                >
                  <div
                    ref={scrollBoxRef}
                    className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-[#E8B86D]/20 bg-[#09090B] p-4 font-mono text-[20px] leading-relaxed"
                  >
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className={
                          item.type === "cmd"
                            ? "text-[#F5F0E6]"
                            : item.type === "accent"
                            ? "text-[#E8B86D]"
                            : "text-[#A8A29E]"
                        }
                      >
                        {item.text}
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      runCommand(input);
                      setInput("");
                    }}
                    className="mt-4 flex items-center gap-4 rounded-lg border border-[#E8B86D]/25 bg-[#141210] px-5 py-2 font-mono text-[20px]"
                  >
                    <span className="shrink-0 text-[#FF7A1A]">
                      raghav@pc:
                      {cwd === "/home/raghav/portfolio"
                        ? "~"
                        : cwd.startsWith("/home/raghav/portfolio/")
                        ? `~/${cwd.slice("/home/raghav/portfolio/".length)}`
                        : cwd}
                      $
                    </span>
                    <input
                      ref={inputRef}
                      type="text"
                      autoFocus
                      value={input}
                      onChange={(e) => {
                        historyCursorRef.current = -1;
                        setInput(e.target.value);
                      }}
                      onKeyDown={handleTerminalKeyDown}
                      placeholder="whoami | neofetch | apps | help"
                      aria-label="3D Desktop Terminal Command"
                      className="w-full bg-transparent text-[#F5F0E6] placeholder-[#A8A29E]/50 outline-none"
                    />
                  </form>
                </div>
              )}
            </div>
          )}

          {/* Interactive React Bits Dock (Magnification, Bounce & Context Menu) */}
          <Dock
            items={dockItems}
            position="bottom"
            theme="dark"
            tiles={false}
            baseItemSize={62}
            magnification={84}
            distance={190}
            panelHeight={82}
            gap={12}
            roundness={0.55}
            bounce
            showLabels
            showIndicators
            showBadges
            badgeColor="#FF5F56"
            accentColor="#FFFFFF"
            className="desktop-os-dock"
            style={{
              zIndex: 30,
              bottom: 18,
              ["--dock-panel" as string]:
                "linear-gradient(180deg, rgba(255, 255, 255, 0.16) 0%, rgba(28, 25, 32, 0.38) 100%)",
              ["--dock-panel-edge" as string]: "rgba(255, 255, 255, 0.24)",
              ["--dock-panel-highlight" as string]: "rgba(255, 255, 255, 0.45)",
              ["--dock-panel-shadow" as string]:
                "0 22px 44px -14px rgba(0, 0, 0, 0.78), 0 6px 16px -6px rgba(0, 0, 0, 0.55)",
              ["--dock-label" as string]: "rgba(18, 17, 20, 0.88)",
              ["--dock-label-ink" as string]: "#F8FAFC",
              ["--dock-dot" as string]: "rgba(255, 255, 255, 0.92)",
              ["--dock-separator" as string]: "rgba(255, 255, 255, 0.22)",
            }}
          />
        </div>
      </div>
    );
  }
);

DesktopOS.displayName = "DesktopOS";

export default DesktopOS;
