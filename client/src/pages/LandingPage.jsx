import Nav from '../components/landing/Nav.jsx'
import Hero from '../components/landing/Hero.jsx'
import Strip from '../components/landing/Strip.jsx'
import HowItWorks from '../components/landing/HowItWorks.jsx'
import WhatYouGet from '../components/landing/WhatYouGet.jsx'
import SecuritySection from '../components/landing/SecuritySection.jsx'
import Gallery from '../components/landing/Gallery.jsx'
import Pricing from '../components/landing/Pricing.jsx'
import Testimonials from '../components/landing/Testimonials.jsx'
import Faq from '../components/landing/Faq.jsx'
import BigCta from '../components/landing/BigCta.jsx'
import Footer from '../components/landing/Footer.jsx'

export default function LandingPage() {
  return (
    <div>
      <Nav />
      <Hero />
      <Strip />
      <HowItWorks />
      <WhatYouGet />
      <SecuritySection />
      <Gallery />
      <Pricing />
      <Testimonials />
      <Faq />
      <BigCta />
      <Footer />
    </div>
  )
}
