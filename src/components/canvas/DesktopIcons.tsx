import { useId } from "react";

export type DesktopIconId =
  | "pulse"
  | "tax"
  | "resume"
  | "speed"
  | "study"
  | "about"
  | "terminal"
  | "contact"
  | "apps"
  | "dock-terminal"
  | "dock-editor"
  | "dock-globe"
  | "dock-settings";

interface DesktopIconProps {
  id: DesktopIconId;
  size?: number | string;
  className?: string;
}

export const DesktopIcon = ({ id, size = 72, className }: DesktopIconProps) => {
  const raw = useId();
  const p = raw.replace(/[^a-zA-Z0-9_-]/g, "");

  const wrapStyle = {
    width: size,
    height: size,
    display: "block",
  };

  switch (id) {
    case "pulse":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14B8A6" />
              <stop offset="48%" stopColor="#0F766E" />
              <stop offset="100%" stopColor="#042F2E" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${p}-wave`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="50%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#2DD4BF" />
            </linearGradient>
            <filter id={`${p}-glow`} x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <clipPath id={`${p}-clip`}>
              <rect x="4" y="4" width="72" height="72" rx="17" />
            </clipPath>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <g clipPath={`url(#${p}-clip)`}>
            <g stroke="#5EEAD4" strokeOpacity="0.16" strokeWidth="1">
              <path d="M22 4V76M40 4V76M58 4V76M4 22H76M4 40H76M4 58H76" />
            </g>
            <rect x="4" y="4" width="72" height="34" fill={`url(#${p}-sheen)`} />
            <path
              d="M9 42H23L29 29L36 55L44 19L51 47L57 42H71"
              fill="none"
              stroke="#2DD4BF"
              strokeOpacity="0.45"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M9 42H23L29 29L36 55L44 19L51 47L57 42H71"
              fill="none"
              stroke={`url(#${p}-wave)`}
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#${p}-glow)`}
            />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#99F6E4"
            strokeOpacity="0.42"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "tax":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E3A5F" />
              <stop offset="55%" stopColor="#0F2038" />
              <stop offset="100%" stopColor="#060D1A" />
            </linearGradient>
            <linearGradient id={`${p}-gold`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="45%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id={`${p}-gold-soft`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#92400E" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M4 21C4 11.6 11.6 4 21 4H59C68.4 4 76 11.6 76 21V36H4V21Z" fill={`url(#${p}-sheen)`} />
          <g stroke="#60A5FA" strokeOpacity="0.14" strokeWidth="1">
            <path d="M14 58H66M14 44H66M14 30H66" />
          </g>
          <rect x="17" y="46" width="8" height="17" rx="2" fill={`url(#${p}-gold-soft)`} />
          <rect x="29" y="38" width="8" height="25" rx="2" fill={`url(#${p}-gold-soft)`} />
          <rect x="41" y="42" width="8" height="21" rx="2" fill={`url(#${p}-gold-soft)`} />
          <rect x="53" y="29" width="9" height="34" rx="2" fill={`url(#${p}-gold)`} />
          <path
            d="M15 41L31 28L43 34L61 17"
            fill="none"
            stroke={`url(#${p}-gold)`}
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M52 17H61V26"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#93C5FD"
            strokeOpacity="0.34"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "resume":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-paper`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#F1F5F9" />
              <stop offset="100%" stopColor="#DCE4EE" />
            </linearGradient>
            <linearGradient id={`${p}-fold`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id={`${p}-badge`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#A78BFA" />
              <stop offset="45%" stopColor="#7C3AED" />
              <stop offset="100%" stopColor="#4338CA" />
            </linearGradient>
            <filter id={`${p}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#0F172A" floodOpacity="0.45" />
            </filter>
          </defs>
          <g filter={`url(#${p}-sh)`}>
            <path d="M16 6H48L62 20V69C62 72.3 59.3 75 56 75H16C12.7 75 10 72.3 10 69V12C10 8.7 12.7 6 16 6Z" fill={`url(#${p}-paper)`} />
            <path d="M48 6V16C48 18.2 49.8 20 52 20H62L48 6Z" fill={`url(#${p}-fold)`} />
          </g>
          <rect x="18" y="18" width="21" height="6" rx="3" fill="#2563EB" />
          <rect x="18" y="30" width="35" height="4" rx="2" fill="#94A3B8" />
          <rect x="18" y="39" width="30" height="4" rx="2" fill="#94A3B8" />
          <rect x="18" y="48" width="26" height="4" rx="2" fill="#CBD5E1" />
          <rect x="18" y="57" width="19" height="4" rx="2" fill="#CBD5E1" />
          <circle cx="57" cy="56" r="15.5" fill={`url(#${p}-badge)`} stroke="#EDE9FE" strokeOpacity="0.7" strokeWidth="1.4" />
          <path
            d="M57 45.5C57.6 51.6 60.4 54.4 66.5 55.5C60.4 56.6 57.6 59.4 57 65.5C56.4 59.4 53.6 56.6 47.5 55.5C53.6 54.4 56.4 51.6 57 45.5Z"
            fill="#FFFFFF"
          />
          <circle cx="63.5" cy="48.5" r="1.8" fill="#DDD6FE" />
        </svg>
      );

    case "speed":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="48%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#BE123C" />
            </linearGradient>
            <linearGradient id={`${p}-wood`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="45%" stopColor="#D6A46E" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
            <linearGradient id={`${p}-pal`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF7ED" />
              <stop offset="100%" stopColor="#FED7AA" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M4 21C4 11.6 11.6 4 21 4H59C68.4 4 76 11.6 76 21V34H4V21Z" fill={`url(#${p}-sheen)`} />
          <path
            d="M40 16C25.2 16 14 26.5 14 39.8C14 52.8 24.8 63 39.5 63C44.5 63 48 59.8 48 55.6C48 53.3 46.8 51.3 45.8 49.7C45 48.4 44.6 47.4 45.4 46.2C46.3 44.8 48.2 44.5 51.6 44.5H55.5C61.8 44.5 66 40.5 66 34.4C66 23.6 54.6 16 40 16Z"
            fill={`url(#${p}-pal)`}
            stroke="#FFFFFF"
            strokeOpacity="0.7"
            strokeWidth="1"
          />
          <circle cx="28" cy="29" r="5" fill="#EF4444" />
          <circle cx="40" cy="24" r="5" fill="#F59E0B" />
          <circle cx="52" cy="28" r="5" fill="#10B981" />
          <circle cx="23" cy="42" r="5" fill="#3B82F6" />
          <circle cx="32" cy="53" r="4.8" fill="#8B5CF6" />
          <g transform="rotate(38 44 42)">
            <rect x="42" y="10" width="5.5" height="36" rx="2.7" fill={`url(#${p}-wood)`} />
            <rect x="41.4" y="42" width="6.7" height="7" rx="1.5" fill="#CBD5E1" />
            <path d="M41.5 49H48L46.5 59C45.5 61.5 43.2 61.5 42.3 59Z" fill="#0EA5E9" />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#FFE4E6"
            strokeOpacity="0.5"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "study":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-cover`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="45%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={`${p}-spine`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#172554" />
              <stop offset="55%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <radialGradient id={`${p}-aura`} cx="50%" cy="48%" r="45%">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.88" />
              <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id={`${p}-bulb`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="55%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F59E0B" />
            </linearGradient>
            <filter id={`${p}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.5" />
            </filter>
          </defs>
          <g filter={`url(#${p}-sh)`}>
            <rect x="14" y="8" width="52" height="63" rx="6" fill="#0F172A" />
            <rect x="13" y="6" width="54" height="58" rx="6" fill={`url(#${p}-cover)`} />
            <rect x="13" y="6" width="10" height="58" rx="4" fill={`url(#${p}-spine)`} />
            <rect x="16" y="60" width="49" height="8" rx="3" fill="#F8FAFC" />
            <line x1="19" y1="64" x2="62" y2="64" stroke="#CBD5E1" strokeWidth="1" />
            <path d="M27 66H37V75L32 71.5L27 75V66Z" fill="#EF4444" />
          </g>
          <circle cx="44" cy="32" r="18" fill={`url(#${p}-aura)`} />
          <path
            d="M44 19C38.4 19 34 23.4 34 28.9C34 32.5 35.8 35.4 38.4 37.3C39.2 38 39.7 39.1 39.7 40.3V41.5H48.3V40.3C48.3 39.1 48.8 38 49.6 37.3C52.2 35.4 54 32.5 54 28.9C54 23.4 49.6 19 44 19Z"
            fill={`url(#${p}-bulb)`}
          />
          <rect x="39.5" y="42.5" width="9" height="3.2" rx="1.4" fill="#CBD5E1" />
          <rect x="40.8" y="46.4" width="6.4" height="3" rx="1.4" fill="#94A3B8" />
          <rect
            x="13.75"
            y="6.75"
            width="52.5"
            height="56.5"
            rx="5.25"
            fill="none"
            stroke="#BFDBFE"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
        </svg>
      );

    case "about":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-paper`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="70%" stopColor="#F3F0E8" />
              <stop offset="100%" stopColor="#DCD6C8" />
            </linearGradient>
            <linearGradient id={`${p}-fold`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C8C2B4" />
              <stop offset="100%" stopColor="#E6E1D6" />
            </linearGradient>
            <linearGradient id={`${p}-pill`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3F3F46" />
              <stop offset="100%" stopColor="#18181B" />
            </linearGradient>
            <filter id={`${p}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.4" floodColor="#0F172A" floodOpacity="0.48" />
            </filter>
          </defs>
          <g filter={`url(#${p}-sh)`}>
            <path d="M22 6H50L64 20V69C64 72.3 61.3 75 58 75H22C18.7 75 16 72.3 16 69V12C16 8.7 18.7 6 22 6Z" fill={`url(#${p}-paper)`} />
            <path d="M50 6V16C50 18.2 51.8 20 54 20H64L50 6Z" fill={`url(#${p}-fold)`} />
          </g>
          <rect x="24" y="21" width="24" height="3.8" rx="1.9" fill="#B8B0A4" />
          <rect x="24" y="29" width="32" height="3.8" rx="1.9" fill="#C7C0B4" />
          <rect x="24" y="57" width="32" height="3.8" rx="1.9" fill="#C7C0B4" />
          <rect x="24" y="65" width="22" height="3.8" rx="1.9" fill="#D5CEC2" />
          <rect
            x="9"
            y="36.5"
            width="36"
            height="19"
            rx="5.5"
            fill={`url(#${p}-pill)`}
            stroke="#71717A"
            strokeOpacity="0.5"
            strokeWidth="1"
          />
          <text
            x="27"
            y="50.5"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="13.5"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="0.5"
          >
            MD
          </text>
        </svg>
      );

    case "terminal":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#32323A" />
              <stop offset="28%" stopColor="#1D1D22" />
              <stop offset="100%" stopColor="#0D0D10" />
            </linearGradient>
            <linearGradient id={`${p}-bar`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#484852" />
              <stop offset="100%" stopColor="#26262C" />
            </linearGradient>
            <clipPath id={`${p}-clip`}>
              <rect x="4" y="4" width="72" height="72" rx="17" />
            </clipPath>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <g clipPath={`url(#${p}-clip)`}>
            <rect x="4" y="4" width="72" height="19" fill={`url(#${p}-bar)`} />
            <circle cx="15" cy="13.5" r="3.4" fill="#FF5F56" />
            <circle cx="25.5" cy="13.5" r="3.4" fill="#FFBD2E" />
            <circle cx="36" cy="13.5" r="3.4" fill="#27C93F" />
            <path
              d="M15 33L25 40.5L15 48"
              fill="none"
              stroke="#FF7A1A"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="29" y="45" width="13" height="3.6" rx="1.8" fill="#FDBA74" />
            <rect x="15" y="55" width="22" height="3.2" rx="1.6" fill="#38BDF8" fillOpacity="0.8" />
            <rect x="41" y="55" width="16" height="3.2" rx="1.6" fill="#4ADE80" fillOpacity="0.85" />
            <rect x="15" y="62.5" width="32" height="3" rx="1.5" fill="#94A3B8" fillOpacity="0.6" />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#E4E4E7"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "contact":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="50%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${p}-env`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DCE8F8" />
            </linearGradient>
            <linearGradient id={`${p}-flap`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <filter id={`${p}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#1E3A8A" floodOpacity="0.45" />
            </filter>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M4 21C4 11.6 11.6 4 21 4H59C68.4 4 76 11.6 76 21V36H4V21Z" fill={`url(#${p}-sheen)`} />
          <g filter={`url(#${p}-sh)`}>
            <rect x="14" y="23" width="52" height="35" rx="6" fill={`url(#${p}-env)`} />
            <path d="M15.5 56L35 40L40 44L45 40L64.5 56" fill="#E2E8F0" fillOpacity="0.85" />
            <path d="M15.5 25L40 45.5L64.5 25Z" fill={`url(#${p}-flap)`} />
            <path
              d="M16 25.5L40 44L64 25.5"
              fill="none"
              stroke="#94A3B8"
              strokeOpacity="0.45"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#BAE6FD"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "apps":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-back`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id={`${p}-front`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="28%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <filter id={`${p}-sh`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.2" floodColor="#000000" floodOpacity="0.42" />
            </filter>
          </defs>
          <g filter={`url(#${p}-sh)`}>
            <path
              d="M10 18C10 14.1 13.1 11 17 11H30.5C32.7 11 34.7 12.1 35.9 13.9L38.2 17.4C39.2 18.9 40.9 19.8 42.7 19.8H63C66.9 19.8 70 22.9 70 26.8V61C70 64.9 66.9 68 63 68H17C13.1 68 10 64.9 10 61V18Z"
              fill={`url(#${p}-back)`}
            />
            <rect x="13" y="23" width="54" height="6" rx="2.5" fill="#FFFBEB" fillOpacity="0.88" />
            <rect x="8" y="27" width="64" height="41" rx="8" fill={`url(#${p}-front)`} />
            <path d="M16 28H64" stroke="#FEF9C3" strokeOpacity="0.85" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        </svg>
      );

    case "dock-terminal":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D2856" />
              <stop offset="55%" stopColor="#3B1232" />
              <stop offset="100%" stopColor="#1D061A" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M4 21C4 11.6 11.6 4 21 4H59C68.4 4 76 11.6 76 21V34H4V21Z" fill={`url(#${p}-sheen)`} />
          <path
            d="M19 28L35 40L19 52"
            fill="none"
            stroke="#F8FAFC"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="39" y="48.5" width="19" height="5.2" rx="2.6" fill="#E9D5FF" />
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#F0ABFC"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "dock-editor":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
            <linearGradient id={`${p}-r1`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id={`${p}-r2`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#2563EB" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M52 15L63 20.5V59.5L52 65L20 40L52 15Z" fill={`url(#${p}-r1)`} fillOpacity="0.86" />
          <path d="M52 15L63 20.5V59.5L52 65V15Z" fill={`url(#${p}-r2)`} />
          <path d="M18 30L52 57L63 59.5L52 65L16 36Z" fill="#0EA5E9" fillOpacity="0.9" />
          <path d="M16 44L52 15L63 20.5L52 24L18 50Z" fill="#7DD3FC" fillOpacity="0.92" />
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#93C5FD"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "dock-globe":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="50%" stopColor="#0EA5E9" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id={`${p}-sheen`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <path d="M4 21C4 11.6 11.6 4 21 4H59C68.4 4 76 11.6 76 21V36H4V21Z" fill={`url(#${p}-sheen)`} />
          <g fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeOpacity="0.95">
            <circle cx="40" cy="40" r="22" />
            <ellipse cx="40" cy="40" rx="10.5" ry="22" />
            <path d="M18 40H62" />
            <path d="M21 29.5C28 33 52 33 59 29.5" />
            <path d="M21 50.5C28 47 52 47 59 50.5" />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#E0F2FE"
            strokeOpacity="0.58"
            strokeWidth="1.5"
          />
        </svg>
      );

    case "dock-settings":
      return (
        <svg viewBox="0 0 80 80" style={wrapStyle} className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`${p}-bg`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#71717A" />
              <stop offset="50%" stopColor="#3F3F46" />
              <stop offset="100%" stopColor="#18181B" />
            </linearGradient>
            <linearGradient id={`${p}-metal`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="48%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <rect x="4" y="4" width="72" height="72" rx="17" fill={`url(#${p}-bg)`} />
          <g transform="translate(40 40)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <rect
                key={deg}
                x="-4.5"
                y="-26"
                width="9"
                height="12"
                rx="2.5"
                fill={`url(#${p}-metal)`}
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="19" fill={`url(#${p}-metal)`} />
            <circle r="12.5" fill="#27272A" />
            <circle r="8.5" fill={`url(#${p}-metal)`} />
            <circle r="4.5" fill="#18181B" />
          </g>
          <rect
            x="4.75"
            y="4.75"
            width="70.5"
            height="70.5"
            rx="16.25"
            fill="none"
            stroke="#E4E4E7"
            strokeOpacity="0.38"
            strokeWidth="1.5"
          />
        </svg>
      );
  }
};
