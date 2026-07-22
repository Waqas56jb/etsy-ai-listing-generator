import { useState } from 'react'
import UploadDrop from './UploadDrop.jsx'
import LoadingSteps from './LoadingSteps.jsx'
import ListingResults from './ListingResults.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useListings } from '../../context/ListingsContext.jsx'
import { LOADING_STEPS, buildListing } from '../../lib/listing.js'

const PRODUCT_TYPES = [
  'T-shirt',
  'Mug',
  'Tote bag',
  'Art print',
  'Hoodie',
  'Sticker',
  'Phone case',
  'Candle',
  'Pillow',
]

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export default function GenerateTab({ user, plan }) {
  const toast = useToast()
  const { history, usedThisMonth, addListing } = useListings()

  const [form, setForm] = useState({
    type: 'Mug',
    size: '11oz, 15oz',
    material: 'Ceramic',
    colors: 'White',
    variants: '11oz, 15oz',
    theme: 'Plant mom · botanical line art',
  })
  const [, setUploadedImage] = useState(null)
  const [listing, setListing] = useState(null)
  const [steps, setSteps] = useState([])
  const [busy, setBusy] = useState(false)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.name?.split(' ')[0] || 'there'

  const pct =
    plan.limit === Infinity
      ? Math.min(usedThisMonth, 100) / 4
      : Math.min(100, (usedThisMonth / plan.limit) * 100)

  const generateListing = async () => {
    const d = {
      type: form.type,
      size: form.size || 'One size',
      material: form.material || 'Premium material',
      colors: form.colors || 'Multi',
      variants: form.variants,
      theme: form.theme,
    }

    setBusy(true)
    setListing(null)
    setSteps([])

    for (let i = 0; i < LOADING_STEPS.length; i++) {
      setSteps((s) => [...s, { text: LOADING_STEPS[i], done: false }])
      await sleep(520)
      setSteps((s) => s.map((row, idx) => (idx === i ? { ...row, done: true } : row)))
    }

    const result = buildListing(d)
    setSteps([])
    setListing(result)
    addListing(d.type, result.title.split('|')[0].trim())
    setBusy(false)
    toast('Listing generated!')
  }

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>
            {greet}, {firstName} 👋
          </h1>
          <p>Let's turn a mockup into money.</p>
        </div>
        <span className="plan-pill">● {plan.label}</span>
      </div>

      <div className="stat-row">
        <div className="stat">
          <span className="mono">Listings this month</span>
          <b>{usedThisMonth}</b>
          <div className="usage-bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="stat">
          <span className="mono">Monthly limit</span>
          <b>{plan.limit === Infinity ? 'Unlimited' : `${plan.limit} / month`}</b>
        </div>
        <div className="stat">
          <span className="mono">In history (auto-deletes in 7d)</span>
          <b>{history.length}</b>
        </div>
      </div>

      <div className="gen-grid">
        {/* ---- 1 · product details ---- */}
        <div className="panel">
          <h2>1 · Product details</h2>

          <UploadDrop onFile={setUploadedImage} />

          <div className="field">
            <label htmlFor="g-type">Product type</label>
            <select id="g-type" value={form.type} onChange={set('type')}>
              {PRODUCT_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          <div className="two-col">
            <div className="field">
              <label htmlFor="g-size">Size / capacity</label>
              <input
                id="g-size"
                placeholder="e.g. 11oz, 15oz"
                value={form.size}
                onChange={set('size')}
              />
            </div>
            <div className="field">
              <label htmlFor="g-material">Material</label>
              <input
                id="g-material"
                placeholder="e.g. Ceramic"
                value={form.material}
                onChange={set('material')}
              />
            </div>
          </div>

          <div className="two-col">
            <div className="field">
              <label htmlFor="g-colors">Colours</label>
              <input
                id="g-colors"
                placeholder="e.g. White, Black"
                value={form.colors}
                onChange={set('colors')}
              />
            </div>
            <div className="field">
              <label htmlFor="g-variants">Available sizes / variants</label>
              <input
                id="g-variants"
                placeholder="e.g. 11oz, 15oz"
                value={form.variants}
                onChange={set('variants')}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="g-theme">Design theme (optional)</label>
            <input
              id="g-theme"
              placeholder="e.g. Plant lover, funny cat quote"
              value={form.theme}
              onChange={set('theme')}
            />
          </div>

          <button
            className="btn btn-magenta btn-block"
            onClick={generateListing}
            disabled={busy}
          >
            {busy ? 'Generating…' : '✨ Generate listing'}
          </button>
        </div>

        {/* ---- 2 · your listing ---- */}
        <div className="panel">
          <h2>2 · Your listing</h2>

          {!listing && steps.length === 0 && (
            <div className="gen-empty">
              <div className="icon">🪄</div>
              Fill in the details and hit <b>Generate</b>.
              <br />
              Your complete Etsy listing appears here with copy buttons.
            </div>
          )}

          {steps.length > 0 && <LoadingSteps steps={steps} />}

          {listing && steps.length === 0 && <ListingResults listing={listing} />}
        </div>
      </div>
    </div>
  )
}
