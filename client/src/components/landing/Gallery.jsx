const SHOTS = [
  {
    src: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=80',
    alt: 'T-shirts on hangers',
    caption: 'Apparel',
  },
  {
    src: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=600&q=80',
    alt: 'Ceramic mug on table',
    caption: 'Drinkware',
  },
  {
    src: 'https://images.unsplash.com/photo-1562408590-e32931084e23?auto=format&fit=crop&w=600&q=80',
    alt: 'Print press in action',
    caption: 'Wall art',
  },
  {
    src: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80',
    alt: 'Tote bag with print',
    caption: 'Totes & more',
  },
]

export default function Gallery() {
  return (
    <section className="section" id="gallery">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">Built for POD</div>
          <h2>Whatever you print, it can list.</h2>
        </div>
        <div className="gallery-grid">
          {SHOTS.map((s) => (
            <figure key={s.caption}>
              <img src={s.src} alt={s.alt} />
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  )
}
