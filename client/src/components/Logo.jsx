import { Link } from 'react-router-dom'

export function LogoMark() {
  return (
    <span className="logo-mark">
      <span />
      <span />
      <span>LP</span>
    </span>
  )
}

export default function Logo({ to = '/', className = '' }) {
  return (
    <Link to={to} className={`logo ${className}`.trim()}>
      <LogoMark />
      ListingPress
    </Link>
  )
}
