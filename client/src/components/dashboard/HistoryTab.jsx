import { copyText } from '../../lib/clipboard.js'
import { useToast } from '../../context/ToastContext.jsx'
import { useListings } from '../../context/ListingsContext.jsx'
import { DAY } from '../../lib/listing.js'

export default function HistoryTab() {
  const toast = useToast()
  const { history, ready } = useListings()

  return (
    <div>
      <div className="dash-head">
        <div>
          <h1>Listing history</h1>
          <p>
            Listings auto-delete 7 days after generation. Copy what you need before they expire.
          </p>
        </div>
      </div>

      <div className="notice">
        ⏳ <b>Retention policy:</b> generated listings are stored for 7 days, uploaded images are
        deleted right after processing.
      </div>

      <div className="panel">
        {ready && history.length === 0 ? (
          <div className="gen-empty">
            <div className="icon">🗂️</div>
            No listings yet — generate your first one from the <b>Generate</b> tab.
          </div>
        ) : (
          <div className="table-wrap">
            <table className="history-table cardify">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Title</th>
                  <th>Created</th>
                  <th>Expires</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {history.map((h) => {
                  const created = h.created_at ? new Date(h.created_at).getTime() : Date.now()
                  const daysLeft = h.expires_at
                    ? Math.max(0, Math.ceil((new Date(h.expires_at).getTime() - Date.now()) / DAY))
                    : Math.max(0, 7 - Math.floor((Date.now() - created) / DAY))
                  return (
                    <tr key={h.id}>
                      <td data-label="Product">
                        <span className="chip">{h.product_type}</span>
                      </td>
                      <td data-role="title">{h.title}</td>
                      <td data-label="Created">{new Date(created).toLocaleDateString()}</td>
                      <td data-label="Expires">
                        <span className="tag-exp">{daysLeft}d left</span>
                      </td>
                      <td data-label="">
                        <button
                          className="copy-mini"
                          onClick={() => copyText(h.title, 'Title', toast)}
                        >
                          copy
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
