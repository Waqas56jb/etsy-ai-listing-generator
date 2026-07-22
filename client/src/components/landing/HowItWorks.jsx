const STEPS = [
  {
    num: 'STEP / 01',
    icon: '🖼️',
    title: 'Upload your mockup',
    body: 'Drop in any product mockup — shirt, mug, print, tote. Our AI reads the design, style and mood straight from the image.',
  },
  {
    num: 'STEP / 02',
    icon: '✏️',
    title: 'Add the details',
    body: "Size or capacity, material, colours, available variants. Thirty seconds of typing — that's all the input it needs.",
  },
  {
    num: 'STEP / 03',
    icon: '📋',
    title: 'Copy your listing',
    body: 'Title, description, meta description, 13 tags and alt text appear on screen with one-click copy buttons. Paste into Etsy. Done.',
  },
]

export default function HowItWorks() {
  return (
    <section className="section" id="how">
      <div className="container">
        <div className="section-head">
          <div className="eyebrow">How it works</div>
          <h2>Three steps. No copywriting. No SEO guesswork.</h2>
          <p>
            The exact workflow taught inside POD Launch Pro — now running as a private tool, so you
            never touch a prompt.
          </p>
        </div>
        <div className="steps">
          {STEPS.map((s) => (
            <div className="step" key={s.num}>
              <div className="num">{s.num}</div>
              <div className="icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
