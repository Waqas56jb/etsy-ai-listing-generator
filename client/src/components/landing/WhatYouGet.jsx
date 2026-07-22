const ITEMS = [
  { label: 'SEO title (140 chars)', body: '— front-loaded keywords buyers actually search' },
  { label: 'Full description', body: '— benefits, materials, sizing, care, shipping notes' },
  { label: '13 tags', body: '— long-tail, mixed intent, under 20 characters each' },
  { label: 'Meta description', body: '— for Google traffic to your listing' },
  { label: 'Alt text', body: '— accessibility + image SEO in one line' },
]

export default function WhatYouGet() {
  return (
    <section className="section preview" id="preview">
      <div className="container preview-grid">
        <div>
          <div className="eyebrow">What you get</div>
          <h2 className="mb-3 mt-[14px] font-display text-[clamp(1.9rem,3.5vw,2.5rem)] font-semibold leading-[1.15]">
            Every field Etsy asks for. Written for you.
          </h2>
          <p className="text-muted">
            One generation gives you a complete, paste-ready listing — optimised the way top POD
            sellers do it.
          </p>
          <ul className="check-list">
            {ITEMS.map((i) => (
              <li key={i.label}>
                <span className="tick">✓</span>
                <span>
                  <b>{i.label}</b> {i.body}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <img
          className="shot"
          src="https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80"
          alt="Folded printed t-shirts ready for an Etsy shop"
        />
      </div>
    </section>
  )
}
