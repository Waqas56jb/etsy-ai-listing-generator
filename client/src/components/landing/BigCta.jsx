import { Link } from 'react-router-dom'

export default function BigCta() {
  return (
    <section className="section">
      <div className="container">
        <div className="big-cta">
          <h2>Your next 50 listings are one upload away.</h2>
          <p>Join 900+ POD Launch Pro members who stopped staring at blank Etsy forms.</p>
          <Link to="/signup" className="btn">
            Create your account →
          </Link>
        </div>
      </div>
    </section>
  )
}
