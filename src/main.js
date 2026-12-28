import './locale.js'
import '@fontsource-variable/manrope'
import './style.css'
import {
  createElement,
  MapPin,
  Mouse,
  Plus,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveHorizontal,
  VolumeX,
  Volume2,
  Sun,
  Moon,
  CircleHelp,
  X,
} from 'lucide'
import { sections, enhanceSection, workMedia } from './sections.js'
import './sky.js'
import { specials, activate, stamp } from './activities.js'
const $ = (s) => document.querySelector(s)
const icons = {
  MapPin,
  Mouse,
  Plus,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  MoveHorizontal,
  VolumeX,
  Sun,
  CircleHelp,
  X,
}
document
  .querySelectorAll('[data-i]')
  .forEach((i) => i.replaceWith(createElement(icons[i.dataset.i])))
const clock = () =>
  ($('time').textContent = new Date().toLocaleTimeString('en-GB', {
    timeZone: 'Africa/Tunis',
    hour: '2-digit',
    minute: '2-digit',
  }))
clock()
setInterval(clock, 10000)

const dialog = $('dialog')
const pages = {
  ...specials,
  ...sections,
  help: [
    'Studio guide',
    'From desk to coast',
    `
   <p>Drag to orbit. Spin the chair, bounce the ball, toss the wooden blocks or click the lamp to change the lighting.</p>
   <p>The monitor opens my projects. Try the keyboard for my tools, the clock for my career, or the artwork for my story.</p>
   <p>Scroll down, swipe up on the room or select Kélibia to explore town. Move with ZQSD, WASD, arrow keys or a drag. Use E near a stop, or press M to teleport.</p>
   <p>Ride the coastal train for a guided tour, rent a scooter, visit the arcade or explore the engineering museum. Try the sunset button for a changing sky.</p>
   <button class="cta" data-page="town">Explore Kélibia →</button>`,
  ],
}
let scene,
  sound = false,
  ctx
function play(freq = 390) {
  if (!sound) return
  const tone = ctx.createOscillator(),
    gain = ctx.createGain(),
    now = ctx.currentTime
  tone.frequency.value = freq
  tone.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.1)
  gain.gain.setValueAtTime(0.053, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24)
  tone.connect(gain).connect(ctx.destination)
  tone.start()
  tone.stop(now + 0.25)
}

let explorer,
  inTown = false,
  transition = false,
  pending
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
function leave() {
  explorer?.leave()
  scene?.sleep(false)
  inTown = false
  scene?.focus()
  document.body.classList.remove('travelling')
  document.querySelector('main').inert = false
  $('header').inert = $('footer').inert = false
}
async function travel() {
  if (transition || inTown) return
  transition = true
  if (dialog.open) dialog.close()
  scene?.focus('town')
  document.body.classList.add('travelling')
  try {
    const [mod] = await Promise.all([
      import('./explore.js'),
      new Promise((r) => setTimeout(r, reduced ? 0 : 470)),
    ])
    explorer ??= mod.createExplorer({ show, exit: leave, play })
    explorer.enter()
    scene?.sleep(true)
    inTown = true
    document.querySelector('main').inert = true
    $('header').inert = $('footer').inert = true
  } catch (err) {
    console.error(err)
    leave()
    show('map', [
      'Kélibia',
      'Explore without 3D',
      '<p>The 3D town could not load. Visit the portfolio stops directly.</p>' +
        Object.keys(sections)
          .map(
            (k) =>
              `<button class="folio-link" data-page="${k}">${sections[k][1]} →</button>`,
          )
          .join(''),
    ])
  } finally {
    transition = false
  }
}
function openPage(name) {
  clearTimeout(pending)
  if (transition) return
  play()
  if (name === 'town') return travel()
  if (name === 'studio') {
    leave()
    scene?.reset()
    return
  }
  if (dialog.open || !scene || reduced || name === 'help') return show(name)
  scene.focus(name)
  pending = setTimeout(() => show(name), 420)
}
dialog.addEventListener('close', () => {
  $('article').replaceChildren()
  if (!inTown && !transition) {
    scene?.sleep(false)
    scene?.focus()
  }
})
function show(name, data = pages[name]) {
  dialog.dataset.section = name
  stamp(name)
  const [tag, title, body] = data
  $('.bar strong').textContent = tag
  $('article').innerHTML = `<h2 id="heading">${title}</h2>${body}`
  if ($('#tour'))
    $('#tour').innerHTML =
      `<video controls playsinline preload="none" poster="${workMedia('talentoo.jpg')}" src="${workMedia('talentoo-tour.mp4')}" aria-label="Talentoo app walkthrough"></video>`
  if ($('#startRace'))
    $('#startRace').onclick = () => {
      dialog.close()
      explorer.startRace()
    }
  scene?.sleep(true)
  dialog.showModal()
  enhanceSection(name)
  activate(name, show)
  if ($('#sipCoffee'))
    $('#sipCoffee').onclick = async () => {
      dialog.close()
      if (!inTown) await travel()
      explorer?.sip()
    }
  if ($('#playFootball'))
    $('#playFootball').onclick = async () => {
      dialog.close()
      if (!inTown) await travel()
      explorer?.challenge()
    }
  dialog.scrollTop = 0
  if ($('#copy'))
    $('#copy').onclick = async (e) => {
      try {
        await navigator.clipboard.writeText('amin.bencheikh97@gmail.com')
        e.target.textContent = 'Email copied'
      } catch {
        e.target.textContent = 'Select the address above to copy'
      }
    }
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-page]')
  if (link) openPage(link.dataset.page)
  if (e.target === dialog || e.target.closest('#close')) dialog.close()
})
let scroll = 0,
  timer
window.addEventListener(
  'wheel',
  (e) => {
    if (dialog.open || e.ctrlKey) return
    if (inTown) {
      explorer.wheel(e.deltaY)
      return
    }
    clearTimeout(timer)
    scroll += e.deltaY
    if (scroll > 50) {
      openPage('town')
      scroll = 0
    }
    timer = setTimeout(() => (scroll = 0), 260)
  },
  { passive: true },
)
const soundtrack = new Audio()
soundtrack.preload = 'none'
soundtrack.src = '/kelibia.mp3'
soundtrack.loop = true
soundtrack.volume = 0.35
document.addEventListener(
  'play',
  (e) => {
    if (e.target.tagName === 'VIDEO') soundtrack.volume = 0.095
  },
  true,
)
document.addEventListener(
  'pause',
  (e) => {
    if (e.target.tagName === 'VIDEO') soundtrack.volume = 0.35
  },
  true,
)
dialog.addEventListener('close', () => (soundtrack.volume = 0.35))
$('#sound').onclick = () => {
  ctx ??= new AudioContext()
  ctx.resume()
  sound = !sound
  $('#sound').setAttribute('aria-pressed', String(sound))
  if (sound) soundtrack.play().catch(() => {})
  else soundtrack.pause()
  if (!inTown) scene?.music()
  $('#sound').replaceChildren(createElement(sound ? Volume2 : VolumeX))
  $('#sound').ariaLabel = sound ? 'Turn sound off' : 'Turn sound on'
  play(520)
}
$('#light').onclick = () => {
  const night = document.body.classList.toggle('night')
  $('#light').replaceChildren(createElement(night ? Moon : Sun))
  $('#light').ariaLabel = night ? 'Switch to day' : 'Switch to night'
  scene?.light(night)
  explorer?.light(night)
  play(260)
}
function pick(name) {
  if (['work', 'desk'].includes(name)) openPage('work')
  else if (['keyboard', 'shelf'].includes(name)) openPage('tools')
  else if (['clock', 'library', 'notebooks'].includes(name)) openPage('career')
  else if (['board', 'town'].includes(name)) openPage('town')
  else if (name === 'talent') openPage('talentoo')
  else if (['mug', 'about'].includes(name)) openPage('about')
  else if (name === 'contact') openPage('contact')
  else if (['lamp', 'window', 'lights'].includes(name)) $('#light').click()
  else if (name === 'radio') $('#sound').click()
  else play(name === 'ball' ? 160 : 320)
}
import('./room.js')
  .then(async (mod) => {
    scene = await mod.mount($('#room'), pick)
    scene.light(document.body.classList.contains('night'))
  })
  .catch((err) => {
    console.warn('Using the Blender still', err)
    $('#drag').hidden = true
    $('#drag').style.display = 'none'
    $('#room').style.cursor = 'auto'
    const room = $('#room')
    new ResizeObserver(() => {
      const width = Math.min(room.clientWidth, room.clientHeight / 0.9)
      const anchors = [
        [0.607, 0.34],
        [0.823, 0.317],
        [0.7, 0.51],
      ]
      room.querySelectorAll('.spot').forEach((button, i) => {
        const [x, y] = anchors[i]
        button.style.left = room.clientWidth / 2 + (x - 0.5) * width + 'px'
        button.style.top =
          room.clientHeight / 2 + (y - 0.5) * width * 0.9 + 'px'
      })
    }).observe(room)
  })
