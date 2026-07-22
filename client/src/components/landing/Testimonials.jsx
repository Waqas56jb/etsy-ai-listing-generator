const QUOTES = [
  {
    text: "\"I listed 40 new mugs in one afternoon. Before this, one listing took me 25 minutes. The tags alone are better than what I paid an SEO 'expert' for.\"",
    img: 'https://i.pravatar.cc/100?img=47',
    alt: 'Portrait of Hannah R.',
    name: 'Hannah R.',
    role: 'Mug & drinkware shop · UK',
  },
  {
    text: '"The descriptions actually sound like me. I edit maybe one sentence and post. My views went up within two weeks of relisting with the new titles."',
    img: 'https://i.pravatar.cc/100?img=12',
    alt: 'Portrait of Marcus T.',
    name: 'Marcus T.',
    role: 'T-shirt designs · USA',
  },
  {
    text: '"As a non-native English speaker this is the tool I needed. Professional listings, correct grammar, proper keywords — every single time."',
    img: 'https://i.pravatar.cc/100?img=32',
    alt: 'Portrait of Elif K.',
    name: 'Elif K.',
    role: 'Wall art prints · DE',
  },
]

export default function Testimonials() {
  return (
    <section className="section" id="testimonials">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">Member results</div>
          <h2>Sellers who stopped writing listings by hand.</h2>
        </div>
        <div className="quotes">
          {QUOTES.map((q) => (
            <div className="quote" key={q.name}>
              <div className="stars">★★★★★</div>
              <p>{q.text}</p>
              <div className="who">
                <img src={q.img} alt={q.alt} />
                <div>
                  <b>{q.name}</b>
                  <span>{q.role}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
