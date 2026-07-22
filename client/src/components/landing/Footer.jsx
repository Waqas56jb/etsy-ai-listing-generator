import { Link } from 'react-router-dom'
import Logo from '../Logo.jsx'
import SectionLink from '../SectionLink.jsx'

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="foot-grid">
          <div className="foot-brand">
            <Logo className="text-white" />
            <p>
              The members-only AI listing tool from POD Launch Pro — the print-on-demand training
              programme trusted by 900+ sellers.
            </p>
          </div>

          <div>
            <h4>Product</h4>
            <ul>
              <li>
                <SectionLink id="how">How it works</SectionLink>
              </li>
              <li>
                <SectionLink id="preview">What you get</SectionLink>
              </li>
              <li>
                <SectionLink id="pricing">Pricing</SectionLink>
              </li>
              <li>
                <SectionLink id="faq">FAQ</SectionLink>
              </li>
            </ul>
          </div>

          <div>
            <h4>POD Launch Pro</h4>
            <ul>
              <li>
                <Link to="/">The programme</Link>
              </li>
              <li>
                <Link to="/">Success stories</Link>
              </li>
              <li>
                <Link to="/">Blog</Link>
              </li>
              <li>
                <Link to="/">Affiliates</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Support</h4>
            <ul>
              <li>
                <Link to="/">Help centre</Link>
              </li>
              <li>
                <Link to="/">Contact us</Link>
              </li>
              <li>
                <Link to="/">Terms of service</Link>
              </li>
              <li>
                <Link to="/">Privacy policy</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="foot-bottom">
          <span>© 2026 POD Launch Pro · ListingPress. All rights reserved.</span>
          <div className="foot-social">
            <Link to="/">Instagram</Link>
            <Link to="/">YouTube</Link>
            <Link to="/">TikTok</Link>
            <Link to="/">Pinterest</Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
