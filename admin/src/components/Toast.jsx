export default function Toast({ msg, show, bad }) {
  return (
    <div className={`toast${show ? ' show' : ''}`}>
      <span className={`dot${bad ? ' bad' : ''}`} />
      <span>{msg}</span>
    </div>
  )
}
