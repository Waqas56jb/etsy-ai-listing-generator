const ITEMS = [
  'T-shirts',
  'Mugs',
  'Tote bags',
  'Wall art',
  'Stickers',
  'Phone cases',
  'Hoodies',
  'Candles',
  'Pillows',
  'Notebooks',
]

export default function Strip() {
  /* the list is rendered twice so the -50% marquee loops seamlessly */
  return (
    <div className="strip">
      <div className="strip-track">
        {ITEMS.map((item) => (
          <span key={`a-${item}`}>{item}</span>
        ))}
        {ITEMS.map((item) => (
          <span key={`b-${item}`}>{item}</span>
        ))}
      </div>
    </div>
  )
}
