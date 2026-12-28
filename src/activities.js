import { t } from './locale.js'
import './activities.css'
const locations = {
  studio: 'Studio',
  work: 'Project bench',
  talentoo: 'Talentoo',
  tools: 'Workshop',
  career: 'Career trail',
  about: 'Café',
  contact: 'Post office',
  marina: 'Marina',
  fortress: 'Fort',
  race: 'Mansoura',
  cinema: 'Cinema',
  arcade: 'Arcade',
  museum: 'Museum',
  train: 'Coastal train',
  scooter: 'Scooter',
  goal: 'Hat trick',
  finish: 'Petit Paris',
}
let visited = new Set(['studio'])
try {
  visited = new Set([
    ...visited,
    ...JSON.parse(localStorage.getItem('abc-stamps') || '[]'),
  ])
} catch {}
export function stamp(id) {
  if (!locations[id]) return
  visited.add(id)
  try {
    localStorage.setItem('abc-stamps', JSON.stringify([...visited]))
  } catch {}
}
const years = [
  [
    '2021',
    'First steps',
    'xGB',
    'React, Express and the connections between business systems.',
  ],
  [
    '2021',
    'Cloud deployment',
    'Medianet',
    'Django services, Heroku and AI mapping.',
  ],
  [
    '2022',
    'Support portal',
    'Directorate-General for Innovation',
    'From stakeholder interviews to a working PHP portal.',
  ],
  [
    '2023 →',
    'Building for the field',
    'Digital Identity',
    'Web and mobile tools for sales, stock and logistics.',
  ],
]
const rigs = [
  [
    'Interface',
    'React Native',
    'A single mobile interface for sales teams on the road.',
  ],
  ['Service', 'Node.js', 'A shared service for stock requests and approvals.'],
  [
    'Storage',
    'MSSQL',
    'Connect the back office to inventory and accounting records.',
  ],
]
export const specials = {
  fortress: [
    'Fort de Kélibia',
    'Through the telescope',
    `<div class="scope"><span></span></div><div id="epoch"></div><div class="dial">${years.map(([y], i) => `<button data-year="${i}">${y}</button>`).join('')}</div>`,
  ],
  marina: [
    'Club nautique',
    'Rig a windsurfer',
    `<p>Fit three parts of the Sellia stack to the sail. Start with the mobile interface.</p>
 <div class="winds"><svg viewBox="0 0 340 200" role="img" aria-label="Windsurfing board">
 <circle fill="#ffcf70" cx="245" cy="60" r="36"/><path d="M0 158Q80 134 160 158T340 154V200H0Z" fill="#2faea9"/>
 <g id="rig" stroke="#15324c" stroke-width="4" stroke-linejoin="round"><path d="M61 159H259L281 149Q267 182 84 171Z" fill="#fff"/>
 <path d="M155 160L193 14" /><path class="panel" d="M188 21L102 103L165 113Z"/><path class="panel" d="M200 31L179 115L232 132Z"/><path class="panel" d="M94 110L76 132L151 149L162 121Z"/></g></svg>
 <div>${rigs.map(([s], i) => `<button data-rig="${i}">${s}</button>`).join('')}</div></div><p id="rigHint" aria-live="polite">Choose the interface to begin.</p>`,
  ],
  postcard: [
    'Café de Kélibia',
    'My summer postcard',
    '<canvas id="stamps" width="1120" height="1118"></canvas><p id="total"></p><button class="cta" id="saveCard">Save postcard ↓</button>',
  ],
}
export function activate(id, show) {
  const $ = (s) => document.querySelector(s)
  if ($('#postcard')) $('#postcard').onclick = () => show('postcard')
  if (id === 'fortress') {
    const dial = [...document.querySelectorAll('[data-year]')]
    dial.forEach(
      (b, i) =>
        (b.onclick = () => {
          dial.forEach((btn) => btn.setAttribute('aria-pressed', btn === b))
          const [year, title, company, desc] = years[i]
          $('.scope span').textContent = year
          $('.scope').style.backgroundPosition = [
            '0% 70%',
            '45% 50%',
            '100% 65%',
            '90% 20%',
          ][i]
          $('#epoch').innerHTML =
            `<h3>${title}</h3><strong>${company}</strong><p>${desc}</p>`
        }),
    )
    dial[0].click()
  }
  if (id === 'marina') {
    const panels = document.querySelectorAll('.panel')
    const btns = [...document.querySelectorAll('[data-rig]')]
    btns.forEach(
      (b, i) =>
        (b.onclick = () => {
          const [label, stack, note] = rigs[i]
          b.textContent = stack
          b.setAttribute('aria-pressed', true)
          panels[i].style.fill = ['#ff6946', '#fee584', '#007aa6'][i]
          const ready = btns.every((btn) => btn.hasAttribute('aria-pressed'))
          $('#rigHint').textContent =
            label + ' · ' + note + (ready ? ' Ready to sail!' : '')
          if (ready) $('#rig').classList.add('sailing')
        }),
    )
  }
  if (id === 'postcard') {
    const canvas = $('#stamps'),
      ctx = canvas.getContext('2d')
    ctx.fillStyle = '#fff2d6'
    ctx.fillRect(0, 0, 1120, 1118)
    ctx.fillStyle = '#124e69'
    ctx.font = 'italic bold 75px Georgia'
    ctx.direction = 'ltr'
    ctx.fillText(t('Greetings from Kélibia'), 56, 106, 1000)
    ctx.font = 'bold 22px Arial'
    ctx.fillText(
      'CAP BON    /    TUNISIA                                         AMIN BEN CHEIKH',
      60,
      157,
    )
    Object.entries(locations).forEach(([key, title], i) => {
      ctx.save()
      ctx.translate(151 + (i % 4) * 272, 275 + Math.floor(i / 4) * 179)
      ctx.rotate(((i % 3) - 1) * 0.08)
      ctx.strokeStyle = ctx.fillStyle = visited.has(key)
        ? ['#d35535', '#117968', '#235299'][i % 3]
        : '#cebe9f'
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.roundRect(-115, -71, 230, 142, 25)
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.font = 'bold 35px Georgia'
      ctx.fillText(visited.has(key) ? '✦' : '○', 0, -21)
      ctx.font = 'bold 26px Georgia'
      ctx.fillText(t(title), 0, 15, 208)
      ctx.font = 'bold 14px Arial'
      ctx.fillText(
        'K É L I B I A   ·   ' + String(i + 1).padStart(2, '0'),
        0,
        48,
      )
      ctx.restore()
    })
    $('#total').textContent =
      visited.size +
      ' / 17 stamps · Explore the stops, finish a swim and score three goals.'
    $('#saveCard').onclick = () => {
      const link = document.createElement('a')
      link.href = canvas.toDataURL()
      link.download = 'Kelibia.png'
      link.click()
    }
  }
}
