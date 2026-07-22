import { Link } from 'react-router-dom'
import Logo from '../Logo.jsx'
import SectionLink from '../SectionLink.jsx'

export default function Nav() {
  return (
    <nav className="nav">
      <div className="container nav-inner">
        <Logo />
        <div className="nav-links">
          <SectionLink id="how">How it works</SectionLink>
          <SectionLink id="preview">What you get</SectionLink>
          <SectionLink id="security">Security</SectionLink>
          <SectionLink id="pricing">Pricing</SectionLink>
          <SectionLink id="faq">FAQ</SectionLink>
        </div>
        <div className="nav-cta">
          <Link to="/login" className="btn btn-ghost">
            Log in
          </Link>
          <Link to="/signup" className="btn btn-primary">
            Get started
          </Link>
        </div>
      </div>
    </nav>
  )
}
