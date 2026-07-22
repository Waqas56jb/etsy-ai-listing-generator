import Logo from '../Logo.jsx'

/**
 * Two-column auth shell: ink testimonial panel on the left
 * (hidden below 880px), form column on the right.
 */
export default function AuthLayout({ quote, who, badge, children }) {
  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <Logo className="text-white" />
        <div>
          <blockquote>{quote}</blockquote>
          <div className="who">— {who}</div>
        </div>
        <div className="mono text-[.7rem] tracking-[.12em] text-muted">{badge}</div>
      </div>

      <div className="auth-form-col">
        <div className="auth-card">
          <Logo />
          {children}
        </div>
      </div>
    </div>
  )
}
