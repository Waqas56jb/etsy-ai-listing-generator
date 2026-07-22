export default function LoadingSteps({ steps }) {
  return (
    <div className="gen-loading">
      {steps.map((s, i) => (
        <div className={`row${s.done ? ' done' : ''}`} key={i}>
          {s.done ? (
            <span>✓ {s.text}</span>
          ) : (
            <>
              <span className="spinner" /> {s.text}
            </>
          )}
        </div>
      ))}
    </div>
  )
}
