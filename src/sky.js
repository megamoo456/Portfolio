import { t } from './locale.js'
import { reduced } from './motion.js'
import './sky.css'
const sky = document.querySelector('#cosmos')
let seed = 723
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
for (let i = 0; i < 205; i++) {
  const star = document.createElement('i')
  star.style.cssText = `left:${rand() * 100}%;top:${rand() * 100}%;--d:${1 + rand() * 2}px;animation-delay:-${rand() * 6}s`
  if (i % 12 === 0) star.className = 'sparkle'
  const x = parseFloat(star.style.left),
    y = parseFloat(star.style.top)
  if (x < 43 && x > 5 && y > 13 && y < 85) {
    star.style.opacity = '.06'
    star.style.animation = 'none'
  }
  sky.append(star)
}
{
  const el = document.querySelector('#typewriter')
  const words = [
    'scalable platforms',
    'real-time systems',
    'full stack apps',
    'great user experiences',
    'cloud-ready solutions',
  ]
  let index = 0
  function type(deleting) {
    if (reduced) {
      el.textContent = t(words[0])
      return setTimeout(() => type(true), 1200)
    }
    if (document.hidden || document.body.classList.contains('travelling'))
      return setTimeout(() => type(deleting), 1200)
    const phrase = t(words[index])
    el.textContent = phrase.slice(
      0,
      el.textContent.length + (deleting ? -1 : 1),
    )
    if (!el.textContent) {
      index = (index + 1) % words.length
      deleting = false
    }
    const pause = el.textContent === phrase
    setTimeout(() => type(pause || deleting), pause ? 3100 : deleting ? 32 : 68)
  }
  setTimeout(() => type(true), 3800)
  if (!reduced)
    document.querySelectorAll('.stats b').forEach((el, i) => {
      const n = parseInt(el.textContent),
        start = performance.now()
      function tick(t) {
        const f = Math.min(1, Math.max(0, (t - start - i * 90) / 960))
        el.textContent = Math.round(n * (1 - (1 - f) ** 3)) + '+'
        if (f < 1) requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
}
