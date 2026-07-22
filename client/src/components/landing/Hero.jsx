import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import SectionLink from '../SectionLink.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { demoTags, demoTitle } from '../../lib/listing.js'

export default function Hero() {
  const toast = useToast()
  const [typed, setTyped] = useState('')
  const [showTags, setShowTags] = useState(false)

  /* types the demo title 2 characters every 26ms, then stamps in the tags */
  useEffect(() => {
    let i = 0
    let timer
    let cancelled = false

    const step = () => {
      if (cancelled) return
      if (i <= demoTitle.length) {
        setTyped(demoTitle.slice(0, i))
        i += 2
        timer = setTimeout(step, 26)
      } else {
        setShowTags(true)
      }
    }
    step()

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return (
    <header className="hero">
      <div className="container hero-grid">
        <div>
          <div className="eyebrow">A POD Launch Pro members tool</div>
          <h1>
            From product mockup to <em>ready-to-post</em> Etsy listing in 60 seconds.
          </h1>
          <p className="lede">
            Upload a mockup, add a few details, and ListingPress writes your title, description, 13
            tags, meta description and alt text — SEO-ready, in your voice, every time.
          </p>
          <div className="hero-ctas">
            <Link to="/signup" className="btn btn-magenta">
              Create your listing →
            </Link>
            <SectionLink id="how" className="btn btn-ghost">
              See how it works
            </SectionLink>
          </div>
          <div className="hero-trust">
            <div>
              <b>12,400+</b>listings generated
            </div>
            <div>
              <b>900+</b>active members
            </div>
            <div>
              <b>4.9 / 5</b>member rating
            </div>
          </div>
        </div>

        <div className="demo-stack">
          <div className="demo-card">
            <div className="demo-bar">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>{' '}
              input / mockup.jpg
            </div>
            <div className="demo-upload">
              <img
                src="https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=300&q=80"
                alt="White ceramic mug mockup on a wooden table"
              />
              <div className="meta">
                <b>Ceramic mug — 11oz</b>
                Matte finish · Dishwasher safe
                <div className="chips">
                  <span className="chip">White</span>
                  <span className="chip">11oz / 15oz</span>
                  <span className="chip">Ceramic</span>
                </div>
              </div>
            </div>
          </div>

          <div className="demo-arrow">
            <span>↓</span>
          </div>

          <div className="demo-card">
            <div className="demo-bar">
              <span className="dots">
                <i />
                <i />
                <i />
              </span>{' '}
              output / listing.txt
            </div>
            <div className="demo-out">
              <div className="gen-title">
                <span>{typed}</span>
                <span className="cursor" />
              </div>
              <div className="tags">
                {showTags &&
                  demoTags.map((t, n) => (
                    <span key={t} className="chip chip-stamp" style={{ animationDelay: `${n * 90}ms` }}>
                      {t}
                    </span>
                  ))}
              </div>
              <div className="copy-row">
                <button className="copy-mini" onClick={() => toast('Title copied')}>
                  copy title
                </button>
                <button className="copy-mini" onClick={() => toast('Tags copied')}>
                  copy tags
                </button>
                <button className="copy-mini" onClick={() => toast('Description copied')}>
                  copy all
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
