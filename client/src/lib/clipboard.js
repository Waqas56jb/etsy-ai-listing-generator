/**
 * Copies text to the clipboard, falling back to a hidden textarea +
 * document.execCommand for browsers without the async Clipboard API.
 */
export function copyText(txt, label, toast) {
  ;(navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject())
    .then(() => toast(label + ' copied'))
    .catch(() => {
      const ta = document.createElement('textarea')
      ta.value = txt
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
      toast(label + ' copied')
    })
}
