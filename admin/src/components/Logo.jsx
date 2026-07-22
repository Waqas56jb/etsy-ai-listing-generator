export function LogoMark() {
  return (
    <span className="logo-mark">
      <span />
      <span />
      <span>LP</span>
    </span>
  )
}

export default function Logo({ badge, className = '' }) {
  return (
    <div className={`logo ${className}`.trim()}>
      <LogoMark />
      ListingPress
      {badge && (
        <span className="mono text-[.6rem] tracking-[.12em] text-amber">{badge}</span>
      )}
    </div>
  )
}
