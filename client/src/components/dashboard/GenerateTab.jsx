import { useRef, useState } from 'react'
import UploadDrop from './UploadDrop.jsx'
import LoadingSteps from './LoadingSteps.jsx'
import ListingResults from './ListingResults.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { useListings } from '../../context/ListingsContext.jsx'
import { LOADING_STEPS } from '../../lib/listing.js'
import { apiUpload } from '../../lib/api.js'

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

export default function GenerateTab({ user, plan }) {
  const toast = useToast()
  const { history, usage, accessError, addListing } = useListings()

  const [form, setForm] = useState({
    type: 'Mug',
    size: '11oz, 15oz',
    material: 'Ceramic',
    colors: 'White',
    variants: '11oz, 15oz',
  })
  const [file, setFile] = useState(null)
  const [listing, setListing] = useState(null)
  const [steps, setSteps] = useState([])
  const [busy, setBusy] = useState(false)
  const stepTimer = useRef(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const firstName = user?.name?.split(' ')[0] || 'there'

  const limit = usage.limit // null = unlimited
  const used = usage.used || 0
  const pct = limit == null ? Math.min(used, 100) / 4 : Math.min(100, (used / limit) * 100)

  /* advance the progress rows on a timer while the server works */
  const runStepAnimation = () => {
    let i = 0
    setSteps([{ text: LOADING_STEPS[0], done: false }])
    stepTimer.current = setInterval(() => {
      setSteps((prev) => {
        const next = prev.map((r, idx) => (idx === i ? { ...r, done: true } : r))
        i += 1
        if (i < LOADING_STEPS.length) next.push({ text: LOADING_STEPS[i], done: false })
        return next
      })
    }, 1400)
  }
  const stopStepAnimation = () => {
    clearInterval(stepTimer.current)
    setSteps([])
  }

  const generateListing = async () => {
    if (!file) return toast('Please upload a product mockup first')

    setBusy(true)
    setListing(null)
    runStepAnimation()

    const fd = new FormData()
    fd.append('mockup', file)
    fd.append('product_type', form.type)
    fd.append('size', form.size || '')
    fd.append('material', form.material || '')
    fd.append('colors', form.colors || '')
    fd.append('variants', form.variants || '')

    try {
      const data = await apiUpload('/api/generate', fd)
      const l = data.listing
      stopStepAnimation()
      // map the server's fields onto what ListingResults expects
      setListing({
        title: l.title,
        description: l.description,
        tags: l.tags || [],
        meta: l.meta_description,
        alt: l.alt_text,
      })
      addListing(l)
      toast('Listing generated!')
    } catch (e) {
      stopStepAnimation()
      toast(e.message || 'Generation failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const planLabel = plan?.label || 'Member'

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>
            {greet}, {firstName} 👋
          </h1>
          <p>Let's turn a mockup into money.</p>
        </div>
        <span className="plan-pill">● {planLabel}</span>
      </div>

      {accessError && (
        <div className="notice">
          ⚠️ <b>{accessError}</b>
        </div>
      )}

      <div className="stat-row">
        <div className="stat">
          <span className="mono">Listings this month</span>
          <b>{used}</b>
          <div className="usage-bar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="stat">
          <span className="mono">Monthly limit</span>
          <b>{limit == null ? 'Unlimited' : `${limit} / month`}</b>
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

          <UploadDrop onFile={setFile} />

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
              Upload a mockup, fill in the details and hit <b>Generate</b>.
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
