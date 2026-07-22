import { copyText } from '../../lib/clipboard.js'
import { useToast } from '../../context/ToastContext.jsx'

export default function ListingResults({ listing: l }) {
  const toast = useToast()
  const copy = (txt, label) => copyText(txt, label, toast)

  const fullListing = `TITLE\n${l.title}\n\nDESCRIPTION\n${l.description}\n\nTAGS\n${l.tags.join(
    ', ',
  )}\n\nMETA\n${l.meta}\n\nALT TEXT\n${l.alt}`

  return (
    <div>
      <div className="result-block">
        <div className="rb-head">
          <span>Title · {l.title.length}/140</span>
          <button className="copy-mini" onClick={() => copy(l.title, 'title')}>
            copy
          </button>
        </div>
        <div className="rb-body">{l.title}</div>
      </div>

      <div className="result-block">
        <div className="rb-head">
          <span>Description</span>
          <button className="copy-mini" onClick={() => copy(l.description, 'description')}>
            copy
          </button>
        </div>
        <div className="rb-body max-h-[220px] overflow-auto">{l.description}</div>
      </div>

      <div className="result-block">
        <div className="rb-head">
          <span>13 tags</span>
          <button className="copy-mini" onClick={() => copy(l.tags.join(', '), 'tags')}>
            copy
          </button>
        </div>
        <div className="tags">
          {l.tags.map((t) => (
            <span className="chip" key={t}>
              {t}
            </span>
          ))}
        </div>
      </div>

      <div className="result-block">
        <div className="rb-head">
          <span>Meta description · {l.meta.length}/158</span>
          <button className="copy-mini" onClick={() => copy(l.meta, 'meta')}>
            copy
          </button>
        </div>
        <div className="rb-body">{l.meta}</div>
      </div>

      <div className="result-block">
        <div className="rb-head">
          <span>Alt text</span>
          <button className="copy-mini" onClick={() => copy(l.alt, 'alt')}>
            copy
          </button>
        </div>
        <div className="rb-body">{l.alt}</div>
      </div>

      <button
        className="btn btn-primary btn-block"
        onClick={() => copy(fullListing, 'Full listing')}
      >
        📋 Copy entire listing
      </button>
    </div>
  )
}
