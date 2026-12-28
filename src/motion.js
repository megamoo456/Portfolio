// Respect the device setting unless the visitor explicitly chooses otherwise.
const system = matchMedia('(prefers-reduced-motion: reduce)')
let choice
try {
  choice = localStorage.getItem('studio-motion')
} catch {}
export let reduced
function sync() {
  reduced = choice ? choice === 'reduce' : system.matches
  document.documentElement.dataset.motion = reduced ? 'reduce' : 'full'
}
export function setMotion(value) {
  choice = value
  try {
    if (value) localStorage.setItem('studio-motion', value)
    else localStorage.removeItem('studio-motion')
  } catch {}
  sync()
  window.dispatchEvent(new Event('studio-motion'))
}
export const motionChoice = () => choice || ''
system.addEventListener?.('change', () => setMotion(choice))
sync()
