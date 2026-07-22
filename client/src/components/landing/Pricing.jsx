import { Link } from 'react-router-dom'

export default function Pricing() {
  return (
    <section className="section border-t border-line bg-white" id="pricing">
      <div className="container">
        <div className="section-head ml-auto mr-auto text-center">
          <div className="eyebrow justify-center">Pricing</div>
          <h2>Join POD Launch Pro. ListingPress is included.</h2>
          <p>Every plan includes full access to the training programme and this tool.</p>
        </div>

        <div className="pricing-grid">
          {/* ---- Monthly ---- */}
          <div className="price-card">
            <div className="price-name">Monthly</div>
            <div className="price-amount">
              $19<small>/month</small>
            </div>
            <div className="price-note">Perfect for testing the waters.</div>
            <ul className="feat">
              <li>
                <span className="tick">✓</span>Full POD Launch Pro training
              </li>
              <li>
                <span className="tick">✓</span>50 listings / month
              </li>
              <li>
                <span className="tick">✓</span>All output fields + copy buttons
              </li>
              <li>
                <span className="tick">✓</span>Cancel anytime
              </li>
            </ul>
            <Link to="/signup" className="btn btn-ghost btn-block">
              Start monthly
            </Link>
          </div>

          {/* ---- Lifetime (featured) ---- */}
          <div className="price-card featured">
            <div className="price-badge">Best value</div>
            <div className="price-name text-amber">Lifetime</div>
            <div className="price-amount">
              $299<small>&nbsp;one-time</small>
            </div>
            <div className="price-note">Pay once. Member forever.</div>
            <ul className="feat">
              <li>
                <span className="tick">✓</span>Everything in Annual
              </li>
              <li>
                <span className="tick">✓</span>
                <b>Unlimited listings</b>
              </li>
              <li>
                <span className="tick">✓</span>Permanent access — never expires
              </li>
              <li>
                <span className="tick">✓</span>All future updates included
              </li>
              <li>
                <span className="tick">✓</span>Priority support
              </li>
            </ul>
            <Link to="/signup" className="btn btn-magenta btn-block">
              Get lifetime access
            </Link>
          </div>

          {/* ---- Annual ---- */}
          <div className="price-card">
            <div className="price-name">Annual</div>
            <div className="price-amount">
              $149<small>/year</small>
            </div>
            <div className="price-note">Two months free vs monthly.</div>
            <ul className="feat">
              <li>
                <span className="tick">✓</span>Full POD Launch Pro training
              </li>
              <li>
                <span className="tick">✓</span>100 listings / month
              </li>
              <li>
                <span className="tick">✓</span>All output fields + copy buttons
              </li>
              <li>
                <span className="tick">✓</span>Priority email support
              </li>
            </ul>
            <Link to="/signup" className="btn btn-ghost btn-block">
              Start annual
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
