import { SVGProps } from "react";

interface CategoryIconProps {
  category: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
  opacity?: number;
  className?: string;
}

function categoryShape(category: string) {
  switch (category) {
    case "music": // guitar
      return (
        <>
          <circle cx="13" cy="25" r="8" />
          <line x1="13" y1="17" x2="27" y2="5" />
          <rect x="25" y="2" width="6" height="6" rx="1" />
        </>
      );
    case "comedy": // microphone
      return (
        <>
          <rect x="17" y="12" width="6" height="13" rx="3" />
          <line x1="20" y1="12" x2="20" y2="5" />
          <rect x="18" y="2" width="4" height="4" rx="2" />
          <line x1="14" y1="30" x2="26" y2="30" />
          <line x1="20" y1="30" x2="20" y2="25" />
        </>
      );
    case "sports": // runner
      return (
        <>
          <circle cx="20" cy="11" r="3" />
          <line x1="20" y1="14" x2="20" y2="24" />
          <line x1="20" y1="17" x2="12" y2="26" />
          <line x1="20" y1="15" x2="28" y2="9" />
          <line x1="20" y1="15" x2="12" y2="9" />
        </>
      );
    case "theatre": // stage
      return (
        <>
          <line x1="8" y1="30" x2="32" y2="30" />
          <line x1="10" y1="10" x2="10" y2="30" />
          <line x1="30" y1="10" x2="30" y2="30" />
          <line x1="10" y1="10" x2="30" y2="10" />
          <line x1="15" y1="10" x2="15" y2="30" />
          <line x1="25" y1="10" x2="25" y2="30" />
        </>
      );
    case "food": // plate and cutlery
      return (
        <>
          <circle cx="17" cy="27" r="10" />
          <line x1="27" y1="27" x2="35" y2="15" />
          <line x1="29" y1="27" x2="37" y2="13" />
          <line x1="31" y1="27" x2="37" y2="15" />
        </>
      );
    case "film": // reel
      return (
        <>
          <circle cx="20" cy="20" r="9" />
          <circle cx="20" cy="20" r="4" />
          <circle cx="20" cy="20" r="1.5" />
          <path d="M13 20 Q 13 13 20 13 T 27 20 T 20 27 T 13 20" />
        </>
      );
    case "conference": // laptop
      return (
        <>
          <rect x="10" y="24" width="20" height="10" rx="1" />
          <rect x="12" y="6" width="16" height="18" rx="2" />
          <line x1="18" y1="6" x2="18" y2="24" />
        </>
      );
    default:
      return categoryShape("music");
  }
}

export default function CategoryIcon({
  category,
  size = 40,
  color = "#334155",
  strokeWidth = 1.5,
  opacity,
  className,
}: CategoryIconProps) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...(opacity != null ? { style: { opacity } } : {})}
      aria-hidden="true"
    >
      {categoryShape(category)}
    </svg>
  );
}
