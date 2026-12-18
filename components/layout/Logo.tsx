/** Pile de quatre livres en équilibre, légèrement décalés. */
export function Logo({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="11" y="4" width="17" height="6" rx="1.5" fill="var(--logo-1)" transform="rotate(-8 19.5 7)" />
      <rect x="7" y="12" width="22" height="6.5" rx="1.5" fill="var(--logo-2)" />
      <rect x="9" y="20.5" width="23" height="6.5" rx="1.5" fill="var(--logo-3)" />
      <rect x="6" y="29" width="25" height="6.5" rx="1.5" fill="var(--logo-4)" />
    </svg>
  );
}
