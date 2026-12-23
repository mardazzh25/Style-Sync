// Ikon SVG sederhana (gaya garis). Warna mengikuti `currentColor`.
function Svg({ size = 20, children, fill = "none", strokeWidth = 1.7, ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p) => (
  <Svg {...p}>
    <path d="M3 11.5 12 4l9 7.5" />
    <path d="M5.5 10v9.5h13V10" />
    <path d="M10 19.5v-5h4v5" />
  </Svg>
);

export const ShirtIcon = (p) => (
  <Svg {...p}>
    <path d="M8 3.5 3 6l1.8 4.2L7.5 9v11.5h9V9l2.7 1.2L21 6l-5-2.5a4 4 0 0 1-8 0Z" />
  </Svg>
);

export const SparklesIcon = (p) => (
  <Svg {...p}>
    <path d="M10 4.5 11.8 9.2 16.5 11 11.8 12.8 10 17.5 8.2 12.8 3.5 11 8.2 9.2Z" />
    <path d="M18 3.5v3M16.5 5h3" />
    <path d="M18 16.5v3M16.5 18h3" />
  </Svg>
);

export const HeartIcon = ({ filled, ...p }) => (
  <Svg {...p} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20Z" />
  </Svg>
);

export const SlidersIcon = (p) => (
  <Svg {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Svg>
);

export const SunIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.8" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
  </Svg>
);

export const BellIcon = (p) => (
  <Svg {...p}>
    <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15Z" />
    <path d="M10 20.5a2.2 2.2 0 0 0 4 0" />
  </Svg>
);

export const StarIcon = ({ filled, ...p }) => (
  <Svg {...p} fill={filled ? "currentColor" : "none"}>
    <path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8Z" />
  </Svg>
);

export const PlusIcon = (p) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
);

export const ArrowRightIcon = (p) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

export const CheckIcon = (p) => (
  <Svg {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Svg>
);

export const LogOutIcon = (p) => (
  <Svg {...p}>
    <path d="M9 4.5H5.5v15H9" />
    <path d="M15 8l4 4-4 4M19 12H9.5" />
  </Svg>
);

export const HangerIcon = (p) => (
  <Svg {...p}>
    <path d="M12 8.5V7a2.2 2.2 0 1 1 2.2 2.2" />
    <path d="M12 8.5 3 15.2a1.3 1.3 0 0 0 .8 2.3h16.4a1.3 1.3 0 0 0 .8-2.3Z" />
  </Svg>
);

/* ---------- Ilustrasi (lebih besar, 2 warna lembut) ---------- */
function Illustration({ size = 120, children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const DressIllustration = (p) => (
  <Illustration {...p}>
    <circle cx="60" cy="60" r="52" fill="#efe6d8" />
    <path d="M52 38Q60 47 68 38L76 62 98 100H22L44 62Z" fill="#fffefa" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M50 20 52 38M70 20 68 38" stroke="#80664d" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M44 62H76" stroke="#c9a77f" strokeWidth="4" strokeLinecap="round" />
    <path d="M54 66 44 100M66 66 76 100" stroke="#e3d5c0" strokeWidth="2" strokeLinecap="round" />
  </Illustration>
);

export const JacketIllustration = (p) => (
  <Illustration {...p}>
    <circle cx="60" cy="60" r="52" fill="#efe6d8" />
    <path d="M44 24 60 32 76 24 98 38 92 60 82 56V98H38V56l-10 4-6-22Z" fill="#fffefa" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M60 32v66" stroke="#c9a77f" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="66" cy="52" r="1.8" fill="#80664d" />
    <circle cx="66" cy="66" r="1.8" fill="#80664d" />
  </Illustration>
);

export const HeartIllustration = (p) => (
  <Illustration {...p}>
    <circle cx="60" cy="60" r="52" fill="#efe6d8" />
    <path d="M60 92S30 74 30 50a15 15 0 0 1 30-3 15 15 0 0 1 30 3c0 24-30 42-30 42Z" fill="#fffefa" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M42 46c0-4 3-7 7-7" stroke="#c9a77f" strokeWidth="3" strokeLinecap="round" />
  </Illustration>
);

export const WardrobeIllustration = (p) => (
  <Illustration {...p}>
    <circle cx="60" cy="60" r="52" fill="#efe6d8" />
    <path d="M60 30v-5a6 6 0 1 1 6 6" stroke="#80664d" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M60 33 26 62a4 4 0 0 0 2.5 7h63a4 4 0 0 0 2.5-7Z" fill="#fffefa" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M36 82h48" stroke="#c9a77f" strokeWidth="3" strokeLinecap="round" />
    <path d="M44 92h32" stroke="#c9a77f" strokeWidth="3" strokeLinecap="round" />
  </Illustration>
);

export const LookIllustration = (p) => (
  <Illustration {...p}>
    <circle cx="60" cy="60" r="52" fill="#fffefa" opacity=".7" />
    <path d="M44 20 60 27 76 20 94 32 89 52 80 49V70H40V49l-9 3-5-20Z" fill="#fffefa" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M42 74h36l4 30H66l-6-18-6 18H38Z" fill="#c9a77f" stroke="#80664d" strokeWidth="2.5" strokeLinejoin="round" />
  </Illustration>
);
