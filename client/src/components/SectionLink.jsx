/**
 * In-page anchor link.
 *
 * The router owns the URL hash (HashRouter), so section links scroll
 * imperatively instead of setting `location.hash`. `scroll-behavior: smooth`
 * on <html> keeps the motion identical to the original anchor jump.
 */
export default function SectionLink({ id, className = '', children }) {
  const go = (e) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }
  return (
    <a href={`#${id}`} onClick={go} className={className}>
      {children}
    </a>
  )
}
