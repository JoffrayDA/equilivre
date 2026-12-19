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
    case "biblio":
      return (
        <svg {...common}>
          <path d="M5 4v16M9 4v16M13 4v16M16 4.5l4 15" />
        </svg>
      );
    case "achats":
      // Sac de librairie
      return (
        <svg {...common}>
          <path d="M5 8h14l-1 12H6z" />
          <path d="M9 10V6.5a3 3 0 0 1 6 0V10" />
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
