import './museum.css'
import { museumPhrases } from './museumPhrases.js'
import {
  createElement,
  ShoppingBag,
  Cloud,
  CookingPot,
  HelpCircle,
  Gem,
  Flame,
  Box,
  Download,
  Monitor,
} from 'lucide'
const exhibits = [
  [
    'The Ridge',
    3,
    [ShoppingBag, Cloud, CookingPot],
    'React · Hono · WebSockets',
  ],
  ['Mythos', 9, [HelpCircle, Gem, Flame], 'TypeScript · Socket.IO · PixiJS'],
  ['Studio', 15, [Box, Download, Monitor], 'Blender · Meshopt · Three.js'],
]
const label = (i) => museumPhrases[i][0]
export const museum = [
  'Engineering museum',
  'Inside the systems',
  `<div id="blueprint">
   <div id="cases">${exhibits.map(([name], i) => `<button data-case="${i}">${name}</button>`).join('')}</div>
   <div id="flow" role="group" aria-label="Trace a request"></div>
   <div id="plate"><span></span><p aria-live="polite"></p><button id="advanceStep"></button></div>
 </div>`,
]
export function exhibit() {
  const root = document.querySelector('#blueprint')
  const flow = root.querySelector('#flow')
  const next = root.querySelector('#advanceStep')
  function draw(i, step) {
    const [, offset, icons, stack] = exhibits[i]
    root
      .querySelectorAll('[data-case]')
      .forEach((b, n) => b.setAttribute('aria-pressed', i === n))
    if (flow.dataset.index !== String(i)) {
      flow.dataset.index = i
      flow.replaceChildren(
        ...icons.map((icon, n) => {
          const b = document.createElement('button')
          b.append(createElement(icon), label(offset + n))
          b.onclick = () => draw(i, n)
          return b
        }),
      )
    }
    Array.from(flow.children).forEach((b, n) =>
      b.setAttribute('aria-pressed', n === step),
    )
    root.querySelector('#plate span').textContent =
      '0' + (step + 1) + ' / 03   ·   ' + stack
    root.querySelector('p').textContent = label(offset + 3 + step)
    next.textContent = label(step === 2 ? 22 : 21)
    next.onclick = () => draw(i, (step + 1) % 3)
  }
  root
    .querySelectorAll('[data-case]')
    .forEach((b, i) => (b.onclick = () => draw(i, 0)))
  draw(0, 0)
}
