import type { NavIcon as NavIconName } from "@/lib/navigation";

const common = {
  width: 26,
  height: 26,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

export function NavIcon({ name }: { name: NavIconName }) {
  switch (name) {
    case "annees":
      return (
        <svg {...common}>
          <rect x="4" y="5.5" width="16" height="14.5" rx="1.5" />
          <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
        </svg>
      );
    case "biblio":
      return (
        <svg {...common}>
          <path d="M5 4v16M9 4v16M13 4v16M16 4.5l4 15" />
        </svg>
      );
    case "envies":
      return (
        <svg {...common}>
          <path d="M6.5 3.5h11v17l-5.5-4.5-5.5 4.5z" />
        </svg>
      );
    case "bilan":
      return (
        <svg {...common}>
          <path d="M5 20v-6M12 20V4M19 20v-9" />
        </svg>
      );
  }
}
