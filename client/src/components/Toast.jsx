export default function Toast({ msg, show }) {
  return (
    <div className={`toast${show ? ' show' : ''}`}>
      <span className="dot" />
      <span>{msg}</span>
    </div>
  )
}
