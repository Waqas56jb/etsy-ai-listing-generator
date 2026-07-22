const QUESTIONS = [
  {
    q: 'Do I need my own OpenAI account or API key?',
    a: 'No. Everything runs on our server with our keys. You just log in and generate — there is nothing to configure.',
  },
  {
    q: 'What happens to my uploaded images?',
    a: 'Images are analysed and then deleted — immediately after processing, or within 24 hours at the latest. We never keep your artwork.',
  },
  {
    q: 'How long can I access my generated listings?',
    a: 'Each listing stays in your history for 7 days, then auto-deletes. Copy your results into Etsy (or anywhere) before they expire.',
  },
  {
    q: 'What if I cancel my membership?',
    a: 'Access follows your Systeme.io membership automatically. If you cancel or a payment fails, access pauses; rejoin any time and it switches straight back on. Lifetime members keep access forever.',
  },
  {
    q: 'Is there a limit on listings?',
    a: 'Monthly plans include 50 listings per month, Annual includes 100 per month, Lifetime is unlimited. Limits reset on the 1st of each month.',
  },
  {
    q: 'Does it work on mobile?',
    a: 'Yes — the app is fully responsive and works in any modern browser on phone, tablet and desktop. Nothing to install.',
  },
]

export default function Faq() {
  return (
    <section className="section border-t border-line bg-white" id="faq">
      <div className="container">
        <div className="section-head ml-auto mr-auto text-center">
          <div className="eyebrow justify-center">FAQ</div>
          <h2>Questions, answered.</h2>
        </div>
        <div className="faq">
          {QUESTIONS.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
