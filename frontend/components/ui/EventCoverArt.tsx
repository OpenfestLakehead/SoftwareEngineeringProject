interface EventCoverArtProps {
  eventId?: number;
  title?: string;
  city?: string;
  imageUrl?: string | null;
  className?: string;
}

const PALETTES = [
  {
    bgTop: "#FFF2DE",
    bgBottom: "#FED7AA",
    sun: "#F59E0B",
    hillBack: "#6EE7B7",
    hillFront: "#059669",
    accent: "#0038C4",
    lantern: "#FD761A",
  },
  {
    bgTop: "#E8EDFF",
    bgBottom: "#C7D2FE",
    sun: "#2952E3",
    hillBack: "#93C5FD",
    hillFront: "#1D4ED8",
    accent: "#F59E0B",
    lantern: "#00704C",
  },
  {
    bgTop: "#ECFDF5",
    bgBottom: "#A7F3D0",
    sun: "#10B981",
    hillBack: "#34D399",
    hillFront: "#005539",
    accent: "#FD761A",
    lantern: "#0038C4",
  },
  {
    bgTop: "#FFF1EB",
    bgBottom: "#FFDBCA",
    sun: "#FD761A",
    hillBack: "#FDBA74",
    hillFront: "#9D4300",
    accent: "#005539",
    lantern: "#2952E3",
  },
] as const;

function pickVariant(eventId?: number, title?: string): number {
  if (typeof eventId === "number" && Number.isFinite(eventId)) {
    return Math.abs(eventId) % PALETTES.length;
  }
  if (title) {
    let hash = 0;
    for (let i = 0; i < title.length; i += 1) {
      hash = (hash * 31 + title.charCodeAt(i)) | 0;
    }
    return Math.abs(hash) % PALETTES.length;
  }
  return 0;
}

export default function EventCoverArt({
  eventId,
  title = "OpenFest Gathering",
  imageUrl,
  className = "w-full h-full",
}: EventCoverArtProps) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={title}
        className={`object-cover ${className}`}
      />
    );
  }

  const variant = pickVariant(eventId, title);
  const palette = PALETTES[variant];
  const gradId = `coverSky-${variant}-${eventId ?? "preview"}`;

  return (
    <svg
      viewBox="0 0 640 360"
      preserveAspectRatio="xMidYMid slice"
      className={`select-none ${className}`}
      role="img"
      aria-label={`${title} editorial cover artwork`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.bgTop} />
          <stop offset="100%" stopColor={palette.bgBottom} />
        </linearGradient>
      </defs>

      <rect width="640" height="360" fill={`url(#${gradId})`} />

      {/* Warm celestial disc */}
      <circle
        cx={variant % 2 === 0 ? 490 : 160}
        cy="96"
        r="48"
        fill={palette.sun}
        opacity="0.22"
      />
      <circle
        cx={variant % 2 === 0 ? 490 : 160}
        cy="96"
        r="28"
        fill={palette.sun}
        opacity="0.88"
      />

      {/* Soft horizon clouds */}
      <path
        d="M80 120 C80 105, 100 100, 114 108 C124 94, 152 94, 162 108 C176 104, 192 114, 188 128 C188 138, 80 138, 80 120 Z"
        fill="#FFFFFF"
        opacity="0.8"
      />
      <path
        d="M420 142 C420 130, 436 126, 448 132 C456 120, 478 120, 486 132 C498 128, 512 136, 508 148 C508 156, 420 156, 420 142 Z"
        fill="#FFFFFF"
        opacity="0.65"
      />

      {/* Rolling hills / terrain */}
      <path
        d="M-20 250 Q160 175 340 220 Q500 260 660 190 L660 380 L-20 380 Z"
        fill={palette.hillBack}
        opacity="0.9"
      />
      <path
        d="M-20 295 Q210 225 410 275 Q540 305 660 255 L660 380 L-20 380 Z"
        fill={palette.hillFront}
      />

      {/* Decorative festival lanterns / canopy */}
      <path
        d="M-10 54 Q180 96 340 58 Q500 92 650 48"
        fill="none"
        stroke="#1D1B18"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity="0.35"
      />
      <circle cx="140" cy="76" r="7" fill={palette.lantern} />
      <circle cx="240" cy="72" r="6" fill={palette.sun} />
      <circle cx="340" cy="58" r="8" fill={palette.accent} />
      <circle cx="445" cy="73" r="6" fill={palette.lantern} />
      <circle cx="535" cy="64" r="7" fill="#FFFFFF" opacity="0.9" />

      {/* Minimalist amphitheatre arch */}
      <path
        d="M255 280 L255 215 Q320 172 385 215 L385 280 Z"
        fill="#1D1B18"
        opacity="0.88"
      />
      <path
        d="M270 222 Q320 188 370 222"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.8"
      />
      <circle cx="320" cy="242" r="10" fill={palette.sun} opacity="0.9" />
    </svg>
  );
}
