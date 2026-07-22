const CARDS = [
  {
    mono: 'access / 01',
    title: 'Systeme.io connected',
    body: 'Buy the programme, get access instantly. Cancel or lapse, access ends. No emails, no waiting.',
  },
  {
    mono: 'access / 02',
    title: 'Lifetime honoured',
    body: 'Lifetime members are flagged permanently — your login never expires, ever.',
  },
  {
    mono: 'privacy / 03',
    title: 'Server-side AI',
    body: 'The prompt workflow and API keys run on our server only. Never in your browser, page source, or results.',
  },
  {
    mono: 'privacy / 04',
    title: 'Auto-deletion',
    body: 'Uploaded images are wiped after processing. Generated listings auto-delete after 7 days.',
  },
]

export default function SecuritySection() {
  return (
    <section className="section security" id="security">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow text-cyan">Members-only &amp; locked down</div>
          <h2>Your access is managed. The workflow stays invisible.</h2>
          <p>
            ListingPress is connected directly to POD Launch Pro on Systeme.io. Access follows your
            membership — automatically.
          </p>
        </div>
        <div className="sec-grid">
          {CARDS.map((c) => (
            <div className="sec-card" key={c.mono}>
              <div className="mono">{c.mono}</div>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
